import { pool } from "../db/pool.js";

export const getAllEventsFromDB = async () => {
    const result = await pool.query("SELECT * FROM pe;");
    return result.rows;
};

export const getEventByIdFromDB = async (id: number) => {
    const result = await pool.query("SELECT * FROM pe WHERE id = $1", [id]);
    return result.rows[0] ?? null;

};
