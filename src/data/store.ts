import type { Event,  } from "../types/event.js";
import type { Registration } from "../types/registration.js";

let nextRegistrationId = 4;

export function getNextRegistrationId(): number {
    return nextRegistrationId++;
}
function createInitialEvents(): Event[] {
    return [
        {
            id: 1,
            startsAt: "2026-12-10T17:00:00Z",
            title: "JavaScript Istanbul Meetup",
            capacity: 50,
            status: "Open",
            registeredCount: 0,
        },
        {
            id: 2,
            startsAt: "2026-12-10T18:00:00Z",
            title: "Backend Developers Conference",
            capacity: 120,
            status: "Draft",
            registeredCount: 0,
        },
         {
            id: 3,
            startsAt: "2026-11-10T17:00:00Z",
            title: "JavaScript Meetup",
            capacity: 1,
            status: "Open",
            registeredCount: 0,
        },
    ];
    
}

export const events: Event[] = createInitialEvents();
export const registrations: Registration[] = [];
export function resetData() {
    events.splice(0, events.length);
    events.push(...createInitialEvents());
nextRegistrationId = 4
    registrations.splice(0, registrations.length);
}
