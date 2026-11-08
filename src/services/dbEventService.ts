/**
 * PostgreSQL application service. P5's in-memory operations remain separate.
 * The status transition rule is intentionally reused, not duplicated.
 */
import type { CreateEventInput, Event, EventStatus, DeleteEventResult } from "../types/event.js";
import {
    getAllEventsFromDB,
    getEventByIdFromDB,
    createEventInDB,
    deleteEventFromDB,
    updateEventTitleInDB,
    updateEventCapacityInDB,
    updateEventStartsAtInDB,
    updateEventStatusInDB,
} from "../repositories/eventRepository.js";
import type { UpdateEventCapacityResult } from "../repositories/eventRepository.js";
import { updateStatusLogic } from "./eventService.js";

export function listDbEvents(): Promise<Event[]> {
    return getAllEventsFromDB();
}

export function findDbEvent(id: number): Promise<Event | null> {
    return getEventByIdFromDB(id);
}

export function createDbEvent(input: CreateEventInput): Promise<Event> {
    return createEventInDB(input);
}

export function deleteDbEvent(id: number): Promise<DeleteEventResult> {
    return deleteEventFromDB(id);
}

export function changeDbEventTitle(id: number, title: string): Promise<number | null> {
    return updateEventTitleInDB(id, title);
}

export function changeDbEventCapacity(id: number, capacity: number): Promise<UpdateEventCapacityResult> {
    return updateEventCapacityInDB(id, capacity);
}

export function changeDbEventStartsAt(id: number, startsAt: string): Promise<number | null> {
    return updateEventStartsAtInDB(id, startsAt);
}

export type UpdateDbStatusResult =
    | "updated"
    | "not-found"
    | "invalid-transition"
    | "conflict";

export async function updateDbEventStatus(
    id: number,
    newStatus: EventStatus,
): Promise<UpdateDbStatusResult> {
    const event = await getEventByIdFromDB(id);
    if (!event) return "not-found";

    if (!updateStatusLogic(event.status, newStatus)) {
        return "invalid-transition";
    }

    // CAS: another request changing the status after our read must not be overwritten.
    const changed = await updateEventStatusInDB(id, event.status, newStatus);
    return changed ? "updated" : "conflict";
}
