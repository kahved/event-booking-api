import type { Registration } from "../types/registration.js";
import { registrations, getNextRegistrationId } from "../data/store.js";
import type { Event } from "../types/event.js";

export type CreateRegistrationResult =
    | { registration: Registration }
    | { reason: "event-not-open" | "capacity-full" | "already-registered" };

export function createRegistration(
    event: Event,
    name: string,
    email: string,
): CreateRegistrationResult {
    if (event.status !== "Open") {
        return { reason: "event-not-open" };
    }

    if (event.registeredCount >= event.capacity) {
        return { reason: "capacity-full" };
    }

    const normalizedEmail = email.trim().toLowerCase();
    const isAlreadyRegistered = registrations.some(
        (registration) =>
            registration.eventId === event.id &&
            registration.email.trim().toLowerCase() === normalizedEmail,
    );

    if (isAlreadyRegistered) {
        return { reason: "already-registered" };
    }

    const newRegistration: Registration = {
        id: getNextRegistrationId(),
        eventId: event.id,
        name: name.trim(),
        email: normalizedEmail,
        registeredAt: new Date().toISOString(),
    };

    registrations.push(newRegistration);
    event.registeredCount += 1;

    if (event.registeredCount >= event.capacity) {
        event.status = "SoldOut";
    }

    return { registration: newRegistration };
}

export function deleteRegistration(
    event: Event,
    registration: Registration,
): boolean {
    const index = registrations.findIndex(
        (candidate) =>
            candidate.id === registration.id && candidate.eventId === event.id,
    );

    if (index === -1) {
        return false;
    }

    registrations.splice(index, 1);

    event.registeredCount = Math.max(0, event.registeredCount - 1);
    if (event.status === "SoldOut" && event.registeredCount < event.capacity) {
        event.status = "Open";
    }

    return true;
}
