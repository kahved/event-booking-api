import type { Event, CreateEventInput, EventUpdate, DeleteEventResult, EventStatus } from "../types/event.js";
import { events } from "../data/store.js";
import { registrations } from "../data/store.js";
export function getNextEventId(events: Event[]): number {
    return events.length > 0 ? Math.max(...events.map((evn) => evn.id)) + 1 : 1;
}
export function findEventById(eventId: number): Event | undefined {
    return events.find((evn) => evn.id === eventId);
}
export function getAllEvents(): Event[] {
    return events;
}

export function createEvent(input: CreateEventInput): Event {
    const newEvent: Event = {
        id: getNextEventId(events),
        title: input.title,
        capacity: input.capacity,
        status: input.status,
        startsAt: input.startsAt,
        registeredCount: 0,
    };

    events.push(newEvent);

    return newEvent;
}

export function updateEvent(
    eventId: number,
    update: EventUpdate,
): Event | undefined {
    const event = events.find((evn) => evn.id === eventId);

    if (!event) {
        return undefined;
    }

    Object.assign(event, update);

    return event;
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

export function deleteEvent(eventId: number): DeleteEventResult {
    const eventIndex = events.findIndex((evn) => evn.id === eventId);
    if (eventIndex === -1) {
        return "not-found";
    }
    if (
        registrations.some((registration) => registration.eventId === eventId)
    ) {
        return "has-registrations";
    }
    events.splice(eventIndex, 1);
    return "deleted";
}
