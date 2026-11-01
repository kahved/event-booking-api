import type { Request, Response, NextFunction } from "express";
import type { EventUpdate, EventStatus } from "../types/event.js";
import { AppError } from "../errors/AppError.js";
import {
    findEventById,
    createEvent,
    updateStatusLogic,
    deleteEvent,
    getAllEvents,
    updateEvent,
} from "../services/eventService.js";
import { events } from "../data/store.js";
import {
    getAllEventsFromDB,
    getEventByIdFromDB,
} from "../repositories/eventRepository.js";
const VALID_STATUSES: string[] = [
    "Draft",
    "Open",
    "SoldOut",
    "Cancelled",
    "Completed",
];
function isEventStatus(value: unknown): value is EventStatus {
    return typeof value === "string" && VALID_STATUSES.includes(value);
}
export function getEventByIdController(
    req: Request,
    res: Response,
    next: NextFunction,
) {
    const eventId = Number(req.params.id);

    const event = findEventById(eventId);

    if (!event) {
        return next(new AppError("Event bulunamadı.", 404));
    }

    res.json(event);
}

export function createEventController(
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

    const newEvent = createEvent({
        title: title.trim(),
        capacity,
        status,
        startsAt,
    });

    res.status(201).json(newEvent);
}

export function updateEventController(
    req: Request,
    res: Response,
    next: NextFunction,
) {
    const eventId = Number(req.params.id);

    const event = events.find((evn) => evn.id === eventId);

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
    133;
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
        if (!updateStatusLogic(event.status, status)) {
            return next(new AppError("Status değeri güncellenemez.", 400));
        }

        update.status = status;
    }

    const updatedEvent = updateEvent(eventId, update);

    if (!updatedEvent) {
        return next(new AppError("Event bulunamadı.", 404));
    }

    res.json(updatedEvent);
}

export function getAllEventsController(
    _req: Request,
    res: Response,
    _next: NextFunction,
) {
    res.json(getAllEvents());
}

export const getDbEventsController = async (_req: Request, res: Response) => {
    const events = await getAllEventsFromDB();
    return res.status(200).json(events);
};

export const getDbEventsByIdController = async (
    req: Request,
    res: Response,
    next: NextFunction,
) => {
    const eventId = Number(req.params.id);
    const event = await getEventByIdFromDB(eventId);
    if (!event) {
        return next(new AppError("Event bulunamadı.", 404));
    }
    return res.status(200).json(event);
};

export function deleteEventController(
    req: Request,
    res: Response,
    next: NextFunction,
) {
    const eventId = Number(req.params.id);
    const result = deleteEvent(eventId);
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
