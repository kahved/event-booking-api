import type { Request, Response, NextFunction } from "express";
import {
    createDbRegistration,
    deleteDbRegistration,
    getRegistrationsByEventIdService,
} from "../services/dbRegistrationService.js";
import { AppError } from "../errors/AppError.js";

export async function deleteDbRegistrationController(req: Request, res: Response, next: NextFunction) {
    const eventId = Number(req.params.eventId);
    const registrationId = Number(req.params.registrationId);
    if (!Number.isInteger(eventId) || eventId <= 0) return next(new AppError("Geçersiz event ID.", 400));
    if (!Number.isInteger(registrationId) || registrationId <= 0) return next(new AppError("Geçersiz event reg ID.", 400));
    try {
        const result = await deleteDbRegistration(eventId, registrationId);
        if (result === "event-not-found") return next(new AppError("Event bulunamadı.", 404));
        if (result === "registration-not-found") return next(new AppError("Bu etkinliğe ait kayıt bulunamadı.", 404));
        return res.status(204).send();
    } catch (error) {
        return next(error);
    }
}

export async function createDbRegistrationController(
    req: Request,
    res: Response,
    next: NextFunction,
) {
    try {
        if (!req.body || typeof req.body !== "object" || Array.isArray(req.body)) {
            return next(new AppError("Geçersiz registration verisi.", 400));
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

        const eventId = Number(req.params.id);
        const result = await createDbRegistration(
            eventId,
            name.trim(),
            email.trim().toLowerCase(),
        );

        if (result === "event-not-found") {
            return next(new AppError("Event bulunamadı.", 404));
        }
        if (result === "event-not-open") {
            return next(new AppError("Etkinliğe kayıt yapılamaz.", 409));
        }
        if (result === "capacity-full") {
            return next(new AppError("Etkinliğin kapasitesi dolu.", 409));
        }
        if (result === "already-registered") {
            return next(new AppError("Bu e-posta ile zaten kayıt yapılmış.", 409));
        }

        return res.status(201).json(result);
    } catch (error) {
        return next(error);
    }
}

export async function getDbRegistrationsController(
    req: Request,
    res: Response,
    next: NextFunction,
) {
    try {
        const id = Number(req.params.id);

        const registrations = await getRegistrationsByEventIdService(id);

        if (registrations === null) {
            return next(new AppError("Event bulunamadı.", 404));
        }

        return res.status(200).json(registrations);
    } catch (error) {
        return next(error);
    }
}