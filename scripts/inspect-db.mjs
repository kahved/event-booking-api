import pg from 'pg';
const pool = new pg.Pool({ connectionTimeoutMillis: 3000 });
try {
    const columns = await pool.query(`SELECT table_name, column_name, data_type, is_nullable, is_identity
        FROM information_schema.columns WHERE table_schema = 'public' AND table_name IN ('pe', 'pr')
        ORDER BY table_name, ordinal_position`);
    console.log(JSON.stringify(columns.rows, null, 2));
    const constraints = await pool.query(`SELECT conrelid::regclass::text AS table_name, pg_get_constraintdef(oid) AS definition
        FROM pg_constraint WHERE conrelid IN (to_regclass('public.pe'), to_regclass('public.pr'))`);
    console.log(JSON.stringify(constraints.rows, null, 2));
} catch (error) {
    console.error('Database inspection failed:', error.code ?? error.name);
    process.exitCode = 1;
} finally {
    await pool.end();
}