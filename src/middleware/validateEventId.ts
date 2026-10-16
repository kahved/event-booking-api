import { Request, Response, NextFunction } from "express";
import { AppError } from "../errors/AppError.js";
// Event ID middleware
export function validateEventId(req: Request, _res: Response, next: NextFunction) {
    const eventId = Number(req.params.id);
    if (!Number.isInteger(eventId) || eventId <= 0) {
        return next(new AppError("Geçersiz event ID.", 400));
    }
    next();
}
