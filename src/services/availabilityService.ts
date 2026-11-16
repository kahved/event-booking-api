import type { Event } from "../types/event.js";
export { findEventById } from "./eventService.js";

export function remainingSeat(event: Event): number {
    return Math.max(0, event.capacity - event.registeredCount)
}

export function canRegisterFunction(event: Event) {
    if (event.status === "Open" && remainingSeat(event) > 0) {
        return true
    }
    return false
}