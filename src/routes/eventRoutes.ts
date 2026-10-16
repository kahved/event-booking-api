import { Router } from "express";
import {
    getAllEventsController,
    getEventByIdController,
    createEventController,
    updateEventController,
    deleteEventController,
} from "../controllers/eventController.js";
import { validateEventId } from "../middleware/validateEventId.js";

const router = Router();

router.get("/", getAllEventsController);
router.post("/", createEventController);

router.get("/:id", validateEventId, getEventByIdController);

router.patch("/:id", validateEventId, updateEventController);

router.delete("/:id", validateEventId, deleteEventController);

export default router;
