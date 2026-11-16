import { Router } from "express";
import { getEvent as getAvailability } from "../controllers/availabilityController.js";
import {
    getAllEventsController,
    getEventByIdController,
    createEventController,
    updateEventController,
    deleteEventController,
} from "../controllers/eventController.js";
import {
    getDbEventsController,
    getDbEventsByIdController,
    createDbEventController,
    deleteDbEventController,
    updateDbEventController,
} from "../controllers/dbEventController.js";
import { validateEventId } from "../middleware/validateEventId.js";
import {
    createDbRegistrationController,
    getDbRegistrationsController,
    deleteDbRegistrationController,
} from "../controllers/dbRegistrationController.js";

const router = Router();

// P6: PostgreSQL routes. Keep the /db routes above /:id.
router.get("/db", getDbEventsController);
router.post("/db", createDbEventController);
router.get("/db/:id", validateEventId, getDbEventsByIdController);
router.patch("/db/:id", validateEventId, updateDbEventController);
router.delete("/db/:id", validateEventId, deleteDbEventController);
router.get("/db/:id/registrations", validateEventId, getDbRegistrationsController);
router.post("/db/:id/registrations", validateEventId, createDbRegistrationController);
router.delete("/db/:eventId/registrations/:registrationId", deleteDbRegistrationController);
router.get("/db/:id/availability", validateEventId, getAvailability);
router.get("/:id/registrations", validateEventId, getDbRegistrationsController);

// Original P5 contract, now using PostgreSQL exclusively.
router.get("/", getAllEventsController);
router.post("/", createEventController);
router.get("/:id", validateEventId, getEventByIdController);
router.patch("/:id", validateEventId, updateEventController);
router.delete("/:id", validateEventId, deleteEventController);

export default router;
