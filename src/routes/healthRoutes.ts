import { Router } from "express";
import { healthController, getDatabaseHealth } from "../controllers/healthController.js";
const route = Router();

route.get("/", healthController);
route.get("/db", getDatabaseHealth)
export default route