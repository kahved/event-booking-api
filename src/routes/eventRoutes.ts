import { Router } from "express";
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

const router = Router();

// P6: PostgreSQL routes. Keep the /db routes above /:id.
router.get("/db", getDbEventsController);
router.post("/db", createDbEventController);
router.get("/db/:id", validateEventId, getDbEventsByIdController);
router.patch("/db/:id", validateEventId, updateDbEventController);
router.delete("/db/:id", validateEventId, deleteDbEventController);

// P5: Existing in-memory routes and business rules remain operational.
router.get("/", getAllEventsController);
router.post("/", createEventController);
router.get("/:id", validateEventId, getEventByIdController);
router.patch("/:id", validateEventId, updateEventController);
router.delete("/:id", validateEventId, deleteEventController);

export default router;
