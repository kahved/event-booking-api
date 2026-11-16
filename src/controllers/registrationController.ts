import type { Request, Response, NextFunction } from "express";

import { AppError } from "../errors/AppError.js";
import { findEventById } from "../services/eventService.js";

import { createRegistration } from "../services/registrationService.js";
export async function registrationController(
    req: Request,
    res: Response,
    next: NextFunction,
) {
    if (!req.body || typeof req.body !== "object" || Array.isArray(req.body)) {
        return next(new AppError("Geçersiz registration verisi.", 400));
    }
    const eventId = Number(req.params.id);

    const event = await findEventById(eventId);
    if (!event) {
        return next(new AppError("Event bulunamadı.", 404));
    }
    const { name, email } = req.body;

    if (typeof name !== "string" || name.trim() === "") {
        return next(new AppError("Geçersiz name bilgisi.", 400));
    }

    if (
        typeof email !== "string" ||
        email.trim() === "" ||
        !email.includes("@")
    ) {
        return next(new AppError("Geçersiz email bilgisi.", 400));
    }
    const normalizedEmail = email.trim().toLowerCase();

    const result = await createRegistration(
        eventId,
        name.trim(),
        normalizedEmail,
    );

    if (typeof result === "string") {
        const errors = {
            "event-not-found": new AppError("Event bulunamadı.", 404),
            "event-not-open": new AppError("Etkinliğe kayıt yapılamaz", 400),
            "capacity-full": new AppError("Etkinliğe kapasitesi dolu", 400),
            "already-registered": new AppError("Zaten kayıt yaptırdınız.", 409),
        };

        return next(errors[result]);
    }

    return res.status(201).json(result);
}

export { deleteDbRegistrationController as deleteRegistrationController } from "./dbRegistrationController.js";