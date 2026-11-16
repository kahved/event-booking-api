/** Temporary /events/db compatibility endpoints sharing the production database. */
import type { Request, Response, NextFunction } from "express";
import { AppError } from "../errors/AppError.js";
import { VALID_STATUSES, isEventStatus } from "../validation/eventStatus.js";
import {
    listDbEvents,
    findDbEvent,
    createDbEvent,
    deleteDbEvent,
    changeDbEventTitle,
    changeDbEventCapacity,
    changeDbEventStartsAt,
    updateDbEventStatus,
} from "../services/dbEventService.js";

export async function getDbEventsController(
    _req: Request, res: Response, next: NextFunction,
) {
    try {
        return res.status(200).json(await listDbEvents());
    } catch (error) {
        return next(error);
    }
}

export async function getDbEventsByIdController(
    req: Request, res: Response, next: NextFunction,
) {
    try {
        const event = await findDbEvent(Number(req.params.id));
        if (!event) return next(new AppError("Event bulunamadı.", 404));
        return res.status(200).json(event);
    } catch (error) {
        return next(error);
    }
}

export async function createDbEventController(
    req: Request, res: Response, next: NextFunction,
) {
    if (!req.body || typeof req.body !== "object" || Array.isArray(req.body)) {
        return next(new AppError("Geçersiz event verisi.", 400));
    }

    const { title, capacity, status, startsAt } = req.body;
    if (typeof title !== "string" || title.trim() === "") {
        return next(new AppError('Geçerli bir "title" alanı zorunludur ve boş olamaz.', 400));
    }
    if (typeof capacity !== "number" || !Number.isInteger(capacity) || capacity <= 0) {
        return next(new AppError('Geçersiz "capacity" değeri.', 400));
    }
    if (!isEventStatus(status)) {
        return next(new AppError(
            `Geçersiz "status" değeri. Kullanılabilir değerler: ${VALID_STATUSES.join(", ")}`,
            400,
        ));
    }
    if (typeof startsAt !== "string" || Number.isNaN(Date.parse(startsAt))) {
        return next(new AppError('Geçersiz "startsAt" değeri.', 400));
    }

    try {
        const event = await createDbEvent({
            title: title.trim(), capacity, status, startsAt,
        });
        return res.status(201).json(event);
    } catch (error) {
        return next(error);
    }
}

/** Only one supported field may be updated per request (T44-A). */
const PATCH_FIELDS = ["title", "capacity", "startsAt", "status"] as const;
type PatchField = (typeof PATCH_FIELDS)[number];

function getPatchField(body: unknown): PatchField {
    if (!body || typeof body !== "object" || Array.isArray(body)) {
        throw new AppError("Geçersiz event verisi.", 400);
    }
    const fields = Object.keys(body);
    if (fields.length === 0) {
        throw new AppError("En az bir alan gönderilmelidir.", 400);
    }
    const invalid = fields.find((field) => !(PATCH_FIELDS as readonly string[]).includes(field));
    if (invalid) {
        throw new AppError(`Güncellenemeyen alan: "${invalid}".`, 400);
    }
    if (fields.length > 1) {
        throw new AppError("Tek istekte yalnızca bir alan güncellenebilir.", 400);
    }
    return fields[0] as PatchField;
}

export async function updateDbEventController(
    req: Request, res: Response, next: NextFunction,
) {
    try {
        const eventId = Number(req.params.id);
        const field = getPatchField(req.body);
        const value: unknown = req.body[field];

        if (field === "title") {
            if (typeof value !== "string" || value.trim() === "") {
                throw new AppError('Geçerli bir "title" alanı boş olamaz.', 400);
            }
            const updatedId = await changeDbEventTitle(eventId, value.trim());
            if (updatedId === null) throw new AppError("Event bulunamadı.", 404);
            return res.status(200).json({ id: updatedId });
        }

        if (field === "capacity") {
            if (typeof value !== "number" || !Number.isInteger(value) || value <= 0) {
                throw new AppError('"capacity" pozitif bir tam sayı olmalıdır.', 400);
            }
            const result = await changeDbEventCapacity(eventId, value);
            if (result === "not-found") throw new AppError("Event bulunamadı.", 404);
            if (result === "capacity-too-low") {
                throw new AppError("Kapasite kayıtlı kişi sayısından az olamaz.", 409);
            }
            return res.status(200).json({ id: eventId });
        }

        if (field === "startsAt") {
            if (typeof value !== "string" || Number.isNaN(Date.parse(value))) {
                throw new AppError('Geçersiz "startsAt" değeri.', 400);
            }
            const updatedId = await changeDbEventStartsAt(eventId, value);
            if (updatedId === null) throw new AppError("Event bulunamadı.", 404);
            return res.status(200).json({ id: updatedId });
        }

        // Only the status transition goes through the P5 domain rule.
        if (!isEventStatus(value)) {
            throw new AppError("Geçersiz status değeri.", 400);
        }
        const result = await updateDbEventStatus(eventId, value);
        if (result === "not-found") throw new AppError("Event bulunamadı.", 404);
        if (result === "invalid-transition") {
            throw new AppError("Status değeri güncellenemez.", 400);
        }
        if (result === "conflict") {
            throw new AppError("Event durumu başka bir işlem tarafından değiştirildi.", 409);
        }
        return res.status(200).json({ id: eventId });
    } catch (error) {
        return next(error);
    }
}

export async function deleteDbEventController(
    req: Request, res: Response, next: NextFunction,
) {
    try {
        const result = await deleteDbEvent(Number(req.params.id));
        if (result === "not-found") return next(new AppError("Event bulunamadı.", 404));
        if (result === "has-registrations") {
            return next(new AppError("Eventte registrations var", 409));
        }
        return res.status(204).send();
    } catch (error) {
        return next(error);
    }
}
