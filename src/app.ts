import express from "express";
import { requestLogger } from "./middleware/requestLogger.js";
import { errorHandler } from "./middleware/errorHandler.js";
import eventRoutes from "./routes/eventRoutes.js";
import registrationRouter from "./routes/registrationRouter.js"
import healthRoutes from "./routes/healthRoutes.js";
import availabilityRoutes from "./routes/availabilityRoutes.js";
export const app = express();


app.use(express.json());
app.use(requestLogger);
app.use("/health", healthRoutes)
app.use("/events", eventRoutes);
app.use("/events", registrationRouter);
app.use("/events", availabilityRoutes);
app.use(errorHandler);

export default app;
