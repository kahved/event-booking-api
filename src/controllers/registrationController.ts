import type { Request, Response, NextFunction } from "express";

import { AppError } from "../errors/AppError.js";
import { events } from "../data/store.js";
import { registrations } from "../data/store.js";
import { createRegistration, deleteRegistration } from "../services/registrationService.js";
export function registrationController(
    req: Request,
    res: Response,
    next: NextFunction,
) {
    if (!req.body || typeof req.body !== "object" || Array.isArray(req.body)) {
        return next(new AppError("Geçersiz registration verisi.", 400));
    }
    const eventId = Number(req.params.id);

    const event = events.find((evn) => evn.id === eventId);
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

    const result = createRegistration(
        event,
        name.trim(),
        normalizedEmail,
    );

    if ("reason" in result) {
        const errors = {
            "event-not-open": new AppError("Etkinliğe kayıt yapılamaz", 400),
            "capacity-full": new AppError("Etkinliğe kapasitesi dolu", 400),
            "already-registered": new AppError("Zaten kayıt yaptırdınız.", 409),
        };

        return next(errors[result.reason]);
    }

    return res.status(201).json(result.registration);
}

export function deleteRegistrationController(
    req: Request,
    res: Response,
    next: NextFunction,
) {
    const eventId = Number(req.params.eventId);
    const registrationId = Number(req.params.registrationId);

    if (!Number.isInteger(eventId) || eventId <= 0) {
        return next(new AppError("Geçersiz event ID.", 400));
    }

    if (!Number.isInteger(registrationId) || registrationId <= 0) {
        return next(new AppError("Geçersiz event reg ID.", 400));
    }

    const event = events.find((evn) => evn.id === eventId);
    if (!event) {
        return next(new AppError("Event bulunamadı.", 404));
    }
    const registration = registrations.find(
        (rgs) => rgs.id === registrationId && rgs.eventId === eventId,
    );
    if (!registration) {
        return next(new AppError("Bu etkinliğe ait kayıt bulunamadı.", 404));
    }

    deleteRegistration(event, registration);
    return res.status(204).send();
}
