import type { EventStatus, EventUpdate } from "../types/event.js";
import { AppError } from "../errors/AppError.js";
import { inTransaction } from "../db/transaction.js";
import { lockEvent, saveEvent, getEventByIdFromDB, getAllEventsFromDB, createEventInDB, deleteEventFromDB } from "../repositories/eventRepository.js";
export const findEventById = getEventByIdFromDB;
export const getAllEvents = getAllEventsFromDB;
export const createEvent = createEventInDB;
export const deleteEvent = deleteEventFromDB;
export async function updateEvent(id: number, update: EventUpdate) {
    return inTransaction(async client => {
        const event = await lockEvent(client, id);
        if (!event) return undefined;
        if (update.status !== undefined && !updateStatusLogic(event.status, update.status)) {
            throw new AppError("Status değeri güncellenemez.", 400);
        }
        if (update.capacity !== undefined && update.capacity < event.registeredCount) {
            throw new AppError("Kapasite kayıtlı kişi sayısından az olamaz.", 409);
        }
        return saveEvent(client, event, update);
    });
}
export function updateStatusLogic(
    currentStatus: EventStatus,
    newStatus: EventStatus,
): boolean {
    if (currentStatus === "Cancelled" || currentStatus === "Completed") {
        return false;
    }

    if (currentStatus === "Draft") {
        return newStatus === "Open" || newStatus === "Cancelled";
    }

    if (currentStatus === "Open") {
        return (
            newStatus === "SoldOut" ||
            newStatus === "Cancelled" ||
            newStatus === "Completed"
        );
    }

    if (currentStatus === "SoldOut") {
        return newStatus === "Cancelled" || newStatus === "Completed";
    }

    return false;
}
