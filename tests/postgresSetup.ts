import { pool } from "../src/db/pool.js";
import { afterAll } from "vitest";

afterAll(async () => { await pool.end(); });

export async function resetData() {
    const database = process.env.P6_TEST_DATABASE;
    if (!database || !/^event_booking_test_\d+$/.test(database) || process.env.PGDATABASE !== database) {
        throw new Error("Run PostgreSQL tests with npm run test:postgres; development data must not be modified.");
    }
    const current = await pool.query<{ database: string }>('SELECT current_database() AS database');
    if (current.rows[0].database !== database) throw new Error("Unsafe test database connection");
    await pool.query("DELETE FROM pr");
    await pool.query("DELETE FROM pe");
    await pool.query(`INSERT INTO pe (id,title,capacity,status,starts_at) OVERRIDING SYSTEM VALUE VALUES
        (1,'JavaScript Istanbul Meetup',50,'Open','2026-12-10T17:00:00Z'),
        (2,'Backend Developers Conference',120,'Draft','2026-12-10T18:00:00Z'),
        (3,'JavaScript Meetup',1,'Open','2026-11-10T17:00:00Z')`);
    await pool.query("SELECT setval(pg_get_serial_sequence('pe','id'), 3)");
}