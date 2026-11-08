import { pool } from "../db/pool.js";
import type {
    CreateEventInput,
    DbCreatedEventRow,
    DbEventRow,
    DeleteEventResult,
    Event,
    EventStatus,
} from "../types/event.js";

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
        // FK from pr to pe prevents deleting an Event that has registrations.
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

export async function updateEventCapacityInDB(
    id: number, capacity: number,
): Promise<UpdateEventCapacityResult> {
    const result = await pool.query<{ id: number }>(`
        UPDATE pe SET capacity = $1
        WHERE id = $2
          AND $1 >= (SELECT COUNT(*) FROM pr WHERE pr.event_id = pe.id)
        RETURNING id
    `, [capacity, id]);
    if (result.rows.length > 0) return "updated";

    // An unsuccessful UPDATE may mean either missing Event or too-low capacity.
    const existing = await pool.query<{ id: number }>(
        "SELECT id FROM pe WHERE id = $1", [id],
    );
    return existing.rows.length > 0 ? "capacity-too-low" : "not-found";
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
