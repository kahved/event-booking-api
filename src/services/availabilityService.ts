import { events } from "../data/store.js";
import { Event } from "../types/event.js";

export function findEventById(eventId: number): Event | undefined {
    return events.find((evn) => evn.id === eventId);
}

export function remainingSeat(event: Event): number {
    return Math.max(0, event.capacity - event.registeredCount)
}

export function canRegisterFunction(event: Event) {
    if (event.status === "Open" && remainingSeat(event) > 0) {
        return true
    }
    return false
}