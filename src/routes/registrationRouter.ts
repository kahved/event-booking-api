import { Router } from "express";
import { validateEventId } from "../middleware/validateEventId.js";
import { registrationController, deleteRegistrationController } from "../controllers/registrationController.js";

const router = Router();

router.post("/:id/registrations", validateEventId, registrationController);
router.delete(
    "/:eventId/registrations/:registrationId",
    deleteRegistrationController,
);

export default router