import type { Request, Response, NextFunction } from "express";
import type { EventUpdate } from "../types/event.js";
import { VALID_STATUSES, isEventStatus } from "../validation/eventStatus.js";
import { AppError } from "../errors/AppError.js";
import {
    findEventById,
    createEvent,
    deleteEvent,
    getAllEvents,
    updateEvent,
} from "../services/eventService.js";


export async function getEventByIdController(
    req: Request,
    res: Response,
    next: NextFunction,
) {
    const eventId = Number(req.params.id);

    const event = await findEventById(eventId);

    if (!event) {
        return next(new AppError("Event bulunamadı.", 404));
    }

    res.json(event);
}

export async function createEventController(
    req: Request,
    res: Response,
    next: NextFunction,
) {
    if (!req.body || typeof req.body !== "object" || Array.isArray(req.body)) {
        return next(new AppError("Geçersiz event verisi.", 400));
    }

    const { title, capacity, status, startsAt } = req.body;

    if (!title || typeof title !== "string" || title.trim() === "") {
        return next(
            new AppError(
                'Geçerli bir "title" alanı zorunludur ve boş olamaz.',
                400,
            ),
        );
    }

    if (
        typeof capacity !== "number" ||
        !Number.isInteger(capacity) ||
        capacity <= 0
    ) {
        return next(new AppError('Geçersiz "capacity" değeri.', 400));
    }

    if (!isEventStatus(status)) {
        return next(
            new AppError(
                `Geçersiz "status" değeri. Kullanılabilir değerler: ${VALID_STATUSES.join(", ")}`,
                400,
            ),
        );
    }

    if (typeof startsAt !== "string" || Number.isNaN(Date.parse(startsAt))) {
        return next(new AppError('Geçersiz "startsAt" değeri.', 400));
    }

    const newEvent = await createEvent({
        title: title.trim(),
        capacity,
        status,
        startsAt,
    });

    res.status(201).json(newEvent);
}

export async function updateEventController(
    req: Request,
    res: Response,
    next: NextFunction,
) {
    const eventId = Number(req.params.id);

    const event = await findEventById(eventId);

    if (!event) {
        return next(new AppError("Event bulunamadı.", 404));
    }

    if (!req.body || typeof req.body !== "object" || Array.isArray(req.body)) {
        return next(new AppError("Geçersiz güncelleme verisi.", 400));
    }

    const allowedFields = ["title", "capacity", "startsAt", "status"];
    const fields = Object.keys(req.body);

    if (fields.length === 0) {
        return next(new AppError("En az bir alan gönderilmelidir.", 400));
    }

    const invalidField = fields.find((field) => !allowedFields.includes(field));

    if (invalidField) {
        return next(
            new AppError(`Güncellenemeyen alan: "${invalidField}".`, 400),
        );
    }

    const update: EventUpdate = {};

    if (fields.includes("title")) {
        const { title } = req.body;

        if (typeof title !== "string" || title.trim() === "") {
            return next(
                new AppError('Geçerli bir "title" alanı boş olamaz.', 400),
            );
        }

        update.title = title.trim();
    }

    if (fields.includes("capacity")) {
        const { capacity } = req.body;

        if (
            typeof capacity !== "number" ||
            !Number.isInteger(capacity) ||
            capacity <= 0
        ) {
            return next(new AppError('Geçersiz "capacity" değeri.', 400));
        }

        update.capacity = capacity;
    }

    if (fields.includes("startsAt")) {
        const { startsAt } = req.body;

        if (
            typeof startsAt !== "string" ||
            Number.isNaN(Date.parse(startsAt))
        ) {
            return next(new AppError('Geçersiz "startsAt" değeri.', 400));
        }

        update.startsAt = startsAt;
    }

    if (fields.includes("status")) {
        const { status } = req.body;

        if (!isEventStatus(status)) {
            return next(new AppError("Geçersiz status değeri.", 400));
        }


        update.status = status;
    }

    const updatedEvent = await updateEvent(eventId, update);

    if (!updatedEvent) {
        return next(new AppError("Event bulunamadı.", 404));
    }

    res.json(updatedEvent);
}

export async function getAllEventsController(
    _req: Request,
    res: Response,
    _next: NextFunction,
) {
    res.json(await getAllEvents());
}

export async function deleteEventController(
    req: Request,
    res: Response,
    next: NextFunction,
) {
    const eventId = Number(req.params.id);
    const result = await deleteEvent(eventId);
    if (result === "deleted") {
        return res.status(204).send();
    }
    if (result === "not-found") {
        return next(new AppError("Event bulunamadı.", 404));
    }
    if (result === "has-registrations") {
        return next(new AppError("Eventte registrations var", 409));
    }
}
