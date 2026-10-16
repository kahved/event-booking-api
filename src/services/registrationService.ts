import type { Registration } from "../types/registration.js";
import { registrations } from "../data/store.js";
import type { Event } from "../types/event.js";

function getNextRegistrationId(registrations: Registration[]): number {
    return registrations.length > 0
        ? Math.max(...registrations.map((registration) => registration.id)) + 1
        : 1;
}
export function createRegistration(
    event: Event,
    name: string,
    email: string,
): Registration {
    const newRegistration: Registration = {
        id: getNextRegistrationId(registrations),
        eventId: event.id,
        name: name.trim(),
        email: email.trim(),
        registeredAt: new Date().toISOString(),
    };

    registrations.push(newRegistration);
    event.registeredCount += 1;

    if (event.registeredCount >= event.capacity) {
        event.status = "SoldOut";
    }

    return newRegistration;
}

export function deleteRegistration(event: Event, registration: Registration) {
    const index = registrations.findIndex((r) => r.id === registration.id);
    if (index !== -1) {
        registrations.splice(index, 1);
    }

    event.registeredCount = Math.max(0, event.registeredCount - 1);
    if (event.status === "SoldOut" && event.registeredCount < event.capacity) {
        event.status = "Open";
    }
}