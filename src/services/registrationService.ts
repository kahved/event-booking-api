import { createRegistrationInDB, deleteRegistrationFromDB } from "../repositories/registrationRepository.js";
export const createRegistration = createRegistrationInDB;
export const deleteRegistration = deleteRegistrationFromDB;