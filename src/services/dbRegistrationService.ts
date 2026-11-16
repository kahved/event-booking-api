import type { Registration } from "../types/registration.js";
import { getEventByIdFromDB } from "../repositories/eventRepository.js";
import {
    createRegistrationInDB,
    deleteRegistrationFromDB,
    getRegistrationsByEventIdFromDB,
    type CreateRegistrationResult,
} from "../repositories/registrationRepository.js";

export const deleteDbRegistration = deleteRegistrationFromDB;

export async function createDbRegistration(
    eventId: number,
    name: string,
    email: string,
): Promise<CreateRegistrationResult> {
    return createRegistrationInDB(eventId, name, email);
}

export async function getRegistrationsByEventIdService(
    id: number,
): Promise<Registration[] | null> {
    const event = await getEventByIdFromDB(id);

    if (!event) {
        return null;
    }

    return getRegistrationsByEventIdFromDB(id);
}