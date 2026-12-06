import { Client } from "pg";
import { runner } from "node-pg-migrate";

const client = new Client();
await client.connect();
try {
    await runner({
        dbClient: client,
        migrationsTable: "pgmigrations",
        dir: "migrations",
        direction: "up",
    });
} finally {
    await client.end();
}
