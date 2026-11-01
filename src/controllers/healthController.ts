import { type Request, type Response } from "express";
import { pool } from "../db/pool.js";
export function healthController(
    _req: Request,
    res: Response,
) {
    return res.status(200).json({ status: "ok" });
}

export const getDatabaseHealth = async (req: Request, res: Response) => {
    const result = await pool.query("SELECT current_database()");
return res.status(200).json({
    status: "ok",
    database: result.rows[0].current_database,
});
};