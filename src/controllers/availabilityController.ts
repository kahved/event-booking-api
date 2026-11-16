import type { Request, Response, NextFunction } from "express";
import { AppError } from "../errors/AppError.js";
import {
    findEventById,
    remainingSeat,
    canRegisterFunction,
} from "../services/availabilityService.js";

export async function getEvent(req: Request, res: Response, next: NextFunction) {
    const eventId = Number(req.params.id);

    const event = await findEventById(eventId);

    if (!event) {
        return next(new AppError("Event bulunamadı.", 404));
    }

    const responseAvailability = {
        eventId,
        status: event.status,
        capacity: event.capacity,
        registeredCount: event.registeredCount,
        remainingSeats: remainingSeat(event),
        canRegister: canRegisterFunction(event),
    };

    return res.status(200).json(responseAvailability);
}
