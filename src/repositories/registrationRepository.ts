import { pool } from "../db/pool.js";
import type { Registration } from "../types/registration.js";
type DbRegistrationRow = Omit<Registration, "registeredAt"> & {
    registeredAt: Date;
};

export type CreateRegistrationResult =
    | Registration
    | "event-not-found"
    | "event-not-open"
    | "capacity-full"
    | "already-registered";

export async function createRegistrationInDB(
    eventId: number,
    name: string,
    email: string,
): Promise<CreateRegistrationResult> {
    const client = await pool.connect();
    let transactionOpen = false;

    try {
        await client.query("BEGIN");
        transactionOpen = true;

        const eventResult = await client.query<{
            capacity: number;
            status: string;
        }>("SELECT capacity, status FROM pe WHERE id = $1 FOR UPDATE", [
            eventId,
        ]);
        const event = eventResult.rows[0];

        if (!event) {
            await client.query("ROLLBACK");
            transactionOpen = false;
            return "event-not-found";
        }

        if (event.status !== "Open") {
            await client.query("ROLLBACK");
            transactionOpen = false;
            return "event-not-open";
        }

        const normalizedEmail = email.trim().toLowerCase();
        const registrationCheck = await client.query<{
            registeredCount: number;
            emailExists: boolean;
        }>(
            `
            SELECT COUNT(*)::integer AS "registeredCount",
                   COALESCE(
    BOOL_OR(LOWER(BTRIM(email)) = $2),
    false
) AS "emailExists"
            FROM pr
            WHERE event_id = $1
        `,
            [eventId, normalizedEmail],
        );
        const registrationStats = registrationCheck.rows[0];

        if (!registrationStats) {
            throw new Error("Kayıt kontrolleri için sonuç alınamadı.");
        }

        if (registrationStats.emailExists) {
            await client.query("ROLLBACK");
            transactionOpen = false;
            return "already-registered";
        }

        if (registrationStats.registeredCount >= event.capacity) {
            await client.query("ROLLBACK");
            transactionOpen = false;
            return "capacity-full";
        }

        const insertResult = await client.query<DbRegistrationRow>(
            `
            INSERT INTO pr (event_id, name, email)
            VALUES ($1, $2, $3)
            RETURNING id, event_id AS "eventId", name, email,
                      registered_at AS "registeredAt"
        `,
            [eventId, name, normalizedEmail],
        );
        const row = insertResult.rows[0];

        if (!row) {
            throw new Error(
                "Kayıt oluşturuldu ancak kayıt verisi döndürülmedi.",
            );
        }

        if (registrationStats.registeredCount + 1 >= event.capacity) {
            await client.query(
                "UPDATE pe SET status = 'SoldOut' WHERE id = $1",
                [eventId],
            );
        }

        await client.query("COMMIT");
        transactionOpen = false;

        return { ...row, registeredAt: row.registeredAt.toISOString() };
    } catch (error) {
        if (transactionOpen) {
            await client.query("ROLLBACK");
        }
        throw error;
    } finally {
        client.release();
    }
}

export const getRegistrationsByEventIdFromDB = async (
    eventId: number,
): Promise<Registration[]> => {
    const result = await pool.query<DbRegistrationRow>(
        `SELECT id, event_id AS "eventId", name, email,
            registered_at AS "registeredAt"
     FROM pr
     WHERE event_id = $1`,
        [eventId],
    );
    return result.rows.map((row) => ({
        ...row,
        registeredAt: row.registeredAt.toISOString(),
    }));
};

export type DeleteRegistrationResult = "deleted" | "event-not-found" | "registration-not-found";

export async function deleteRegistrationFromDB(
    eventId: number, registrationId: number,
): Promise<DeleteRegistrationResult> {
    const client = await pool.connect();
    try {
        await client.query("BEGIN");
        const eventResult = await client.query<{ capacity: number; status: string }>(
            "SELECT capacity, status FROM pe WHERE id = $1 FOR UPDATE", [eventId],
        );
        const event = eventResult.rows[0];
        if (!event) {
            await client.query("ROLLBACK");
            return "event-not-found";
        }
        const deleted = await client.query(
            "DELETE FROM pr WHERE id = $1 AND event_id = $2 RETURNING id",
            [registrationId, eventId],
        );
        if (!deleted.rows.length) {
            await client.query("ROLLBACK");
            return "registration-not-found";
        }
        const count = await client.query<{ count: number }>(
            "SELECT COUNT(*)::integer AS count FROM pr WHERE event_id = $1", [eventId],
        );
        if (event.status === "SoldOut" && count.rows[0].count < event.capacity) {
            await client.query("UPDATE pe SET status = 'Open' WHERE id = $1", [eventId]);
        }
        await client.query("COMMIT");
        return "deleted";
    } catch (error) {
        await client.query("ROLLBACK");
        throw error;
    } finally {
        client.release();
    }
}
export async function getRegistrationCountByEmail(email: string): Promise<number> {
const normalizedEmail = email.trim().toLowerCase();    const sonuc = await pool.query(`SELECT pr.email, COUNT(pe.id) FROM pr LEFT JOIN pe ON pr.event_id = pe.id WHERE pr.email = $1 GROUP BY email;`, [normalizedEmail])

if (sonuc.rows.length === 0 || !sonuc.rows[0].count) {
    return 0;
  }
  return Number(sonuc.rows[0].count);
}