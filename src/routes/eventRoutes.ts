import { Router } from "express";
import {
    getAllEventsController,
    getEventByIdController,
    createEventController,
    updateEventController,
    deleteEventController,
    getDbEventsController,
    getDbEventsByIdController,
} from "../controllers/eventController.js";
import { validateEventId } from "../middleware/validateEventId.js";

const router = Router();

router.get("/", getAllEventsController);
router.post("/", createEventController);
router.get("/db", getDbEventsController)
router.get("/db/:id", validateEventId, getDbEventsByIdController)
router.get("/:id", validateEventId, getEventByIdController);

router.patch("/:id", validateEventId, updateEventController);

router.delete("/:id", validateEventId, deleteEventController);

export default router;
