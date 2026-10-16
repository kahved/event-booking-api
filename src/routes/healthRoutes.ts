import { Router } from "express";
import { healthController } from "../controllers/healthController.js";
const route = Router();

route.get("/", healthController);

export default route