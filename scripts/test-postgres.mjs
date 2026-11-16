import pg from 'pg';
import { spawnSync } from 'node:child_process';
const admin = new pg.Pool({ connectionTimeoutMillis: 5000 });
const database = `event_booking_test_${Date.now()}`;
try {
    // Identifier is generated locally, never supplied by a request.
    await admin.query(`CREATE DATABASE "${database}"`);
    const test = new pg.Pool({ database });
    try {
        await test.query(`CREATE TABLE pe (
            id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
            title text NOT NULL, capacity integer NOT NULL CHECK (capacity > 0),
            status text NOT NULL DEFAULT 'Draft', starts_at timestamptz NOT NULL);
            CREATE TABLE pr (
            id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
            event_id integer NOT NULL REFERENCES pe(id), name text NOT NULL, email text NOT NULL,
            registered_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP, UNIQUE(event_id,email));`);
    } finally { await test.end(); }
    const result = spawnSync(process.execPath, ['node_modules/vitest/vitest.mjs', 'run', '--no-file-parallelism', '--reporter=dot'], {
        stdio: 'inherit', env: { ...process.env, PGDATABASE: database, P6_TEST_DATABASE: database },
    });
    process.exitCode = result.status ?? 1;
    console.log(`Isolated test database retained: ${database} (no existing database was modified).`);
} catch (error) {
    console.error('Isolated PostgreSQL tests failed:', error.code ?? error.name);
    process.exitCode = 1;
} finally { await admin.end(); }