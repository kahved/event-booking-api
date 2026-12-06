import { pool } from "../db/pool.js";
import type { PoolClient } from "pg";
import type {
    CreateEventInput,
    DbCreatedEventRow,
    DbEventRow,
    DeleteEventResult,
    Event,
    EventStatus,
    EventUpdate,
} from "../types/event.js";

export async function lockEvent(client: PoolClient, id: number): Promise<Event | null> {
    const result = await client.query<DbCreatedEventRow>(
        'SELECT id, title, capacity, status, starts_at AS "startsAt" FROM pe WHERE id = $1 FOR UPDATE', [id],
    );
    const row = result.rows[0];
    if (!row) return null;
    const count = await client.query<{ count: number }>(
        "SELECT COUNT(*)::integer AS count FROM pr WHERE event_id = $1", [id],
    );
    return toEvent({ ...row, registeredCount: count.rows[0].count });
}

export async function saveEvent(client: PoolClient, event: Event, update: EventUpdate): Promise<Event> {
    const updated = { ...event, ...update };
    if (update.capacity !== undefined && update.status === undefined) {
        if (event.status === "SoldOut" && updated.capacity > event.registeredCount) updated.status = "Open";
        if (event.status === "Open" && updated.capacity === event.registeredCount) updated.status = "SoldOut";
    }
    const result = await client.query<DbCreatedEventRow>(
        `UPDATE pe SET title = $2, capacity = $3, status = $4, starts_at = $5
         WHERE id = $1 RETURNING id, title, capacity, status, starts_at AS "startsAt"`,
        [event.id, updated.title, updated.capacity, updated.status, updated.startsAt],
    );
    return toEvent({ ...result.rows[0], registeredCount: event.registeredCount });
}

/** Shared mapping from the pg TIMESTAMPTZ Date to our API's ISO string. */
function toEvent(row: DbEventRow): Event {
    return { ...row, startsAt: row.startsAt.toISOString() };
}

export async function getAllEventsFromDB(): Promise<Event[]> {
    const result = await pool.query<DbEventRow>(`
        SELECT pe.id, pe.title, pe.capacity, pe.status,
               pe.starts_at AS "startsAt",
               COUNT(pr.id)::integer AS "registeredCount"
        FROM pe
        LEFT JOIN pr ON pe.id = pr.event_id
        GROUP BY pe.id
        ORDER BY pe.id ASC
    `);
    return result.rows.map(toEvent);
}

export async function getEventByIdFromDB(id: number): Promise<Event | null> {
    const result = await pool.query<DbEventRow>(`
        SELECT pe.id, pe.title, pe.capacity, pe.status,
               pe.starts_at AS "startsAt",
               COUNT(pr.id)::integer AS "registeredCount"
        FROM pe
        LEFT JOIN pr ON pe.id = pr.event_id
        WHERE pe.id = $1
        GROUP BY pe.id
    `, [id]);
    const row = result.rows[0];
    return row ? toEvent(row) : null;
}

export async function createEventInDB(input: CreateEventInput): Promise<Event> {
    const result = await pool.query<DbCreatedEventRow>(`
        INSERT INTO pe (title, capacity, status, starts_at)
        VALUES ($1, $2, $3, $4)
        RETURNING id, title, capacity, status, starts_at AS "startsAt"
    `, [input.title, input.capacity, input.status, input.startsAt]);
    const row = result.rows[0];
    if (!row) throw new Error("Event oluşturuldu ancak kayıt döndürülmedi.");
    return { ...row, startsAt: row.startsAt.toISOString(), registeredCount: 0 };
}

export async function deleteEventFromDB(id: number): Promise<DeleteEventResult> {
    try {
        const result = await pool.query<{ id: number }>(
            "DELETE FROM pe WHERE id = $1 RETURNING id", [id],
        );
        return result.rows.length === 0 ? "not-found" : "deleted";
    } catch (error) {
        if (typeof error === "object" && error !== null && "code" in error &&
            error.code === "23503") {
            return "has-registrations";
        }
        throw error;
    }
}

export async function updateEventTitleInDB(id: number, title: string): Promise<number | null> {
    const result = await pool.query<{ id: number }>(
        "UPDATE pe SET title = $1 WHERE id = $2 RETURNING id", [title, id],
    );
    return result.rows[0]?.id ?? null;
}

export type UpdateEventCapacityResult = "updated" | "not-found" | "capacity-too-low";

/**
 * Serializes capacity changes with Registration creation.
 * Both operations lock the same pe row before counting registrations.
 * This relies on PostgreSQL's default READ COMMITTED isolation level.
 */
export async function updateEventCapacityInDB(
    id: number, capacity: number,
): Promise<UpdateEventCapacityResult> {
    const client = await pool.connect();
    let transactionOpen = false;

    try {
        await client.query("BEGIN");
        transactionOpen = true;

        // Registration creation locks this exact Event row as well.
        const eventResult = await client.query<{ status: EventStatus }>(
            "SELECT status FROM pe WHERE id = $1 FOR UPDATE",
            [id],
        );

        if (eventResult.rows.length === 0) {
            await client.query("ROLLBACK");
            transactionOpen = false;
            return "not-found";
        }

        // Run this after acquiring the lock so the count is current.
        const countResult = await client.query<{ registeredCount: number }>(
            `SELECT COUNT(*)::integer AS "registeredCount"
             FROM pr WHERE event_id = $1`,
            [id],
        );
        const registeredCount = countResult.rows[0]?.registeredCount;
        if (registeredCount === undefined) {
            throw new Error("Registration sayısı alınamadı.");
        }

        if (capacity < registeredCount) {
            await client.query("ROLLBACK");
            transactionOpen = false;
            return "capacity-too-low";
        }

        const currentStatus = eventResult.rows[0].status;
        const status = currentStatus === "SoldOut" && capacity > registeredCount
            ? "Open"
            : currentStatus === "Open" && capacity === registeredCount
                ? "SoldOut"
                : currentStatus;
        await client.query(
            "UPDATE pe SET capacity = $1, status = $2 WHERE id = $3",
            [capacity, status, id],
        );
        await client.query("COMMIT");
        transactionOpen = false;
        return "updated";
    } catch (error) {
        if (transactionOpen) await client.query("ROLLBACK");
        throw error;
    } finally {
        client.release();
    }
}

export async function updateEventStartsAtInDB(
    id: number, startsAt: string,
): Promise<number | null> {
    const result = await pool.query<{ id: number }>(
        "UPDATE pe SET starts_at = $1 WHERE id = $2 RETURNING id", [startsAt, id],
    );
    return result.rows[0]?.id ?? null;
}

export async function updateEventStatusInDB(
    id: number, currentStatus: EventStatus, newStatus: EventStatus,
): Promise<boolean> {
    const result = await pool.query<{ id: number }>(`
        UPDATE pe SET status = $1
        WHERE id = $2 AND status = $3
        RETURNING id
    `, [newStatus, id, currentStatus]);
    return result.rows.length > 0;
}
