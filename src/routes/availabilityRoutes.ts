import { Router } from "express";
import { validateEventId } from "../middleware/validateEventId.js";
import { getEvent } from "../controllers/availabilityController.js";

const router = Router();
router.get("/:id/availability", validateEventId, getEvent);

export default router;
