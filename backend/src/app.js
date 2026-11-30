import express from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import cookieParser from "cookie-parser";

import { errorHandler } from "./middlewares/error.middleware.js";

import authRoutes from "./routes/auth.routes.js";
import uploadRoutes from "./routes/upload.routes.js";
import farmerRoutes from "./routes/farmer.routes.js";
import cropRoutes from "./routes/crop.routes.js";
import farmRoutes from "./routes/farm.routes.js";
import associationRoutes from "./routes/association.routes.js";
import userRoutes from "./routes/user.routes.js";
import equipmentRoutes from "./routes/equipment.routes.js";
import livestockRoutes from "./routes/livestock.routes.js";
import requestRoutes from "./routes/request.routes.js";
import cronRoutes from "./routes/cron.routes.js";
import roleRoutes from "./routes/role.routes.js";
import healthRoutes from "./routes/health.routes.js";
import legalRoutes from "./routes/legal.routes.js";
import reportRoutes from "./routes/report.routes.js";
import analyticRoutes from "./routes/analytics.routes.js";
import notificationRoutes from "./routes/notification.routes.js";
import { maintenanceRoutes, lookupRoutes } from "./routes/maintenance.routes.js";

const app = express();

const allowedOrigins = [process.env.CLIENT_URL]
  .filter(Boolean)
  .map((url) => url.replace(/\/+$/, ""));

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin) {
        return callback(null, true);
      }

      const normalizedOrigin = origin.replace(/\/+$/, "");
      if (allowedOrigins.includes(normalizedOrigin)) {
        return callback(null, true);
      }

      callback(new Error(`Origin ${origin} not allowed by CORS`));
    },
    credentials: true,
  }),
);

app.use(express.json());
app.use(cookieParser());
app.use(helmet());
app.use(morgan("dev"));

app.use("/api/health", healthRoutes);
app.use("/api/legal", legalRoutes);
app.use("/api/auth", authRoutes);
app.use("/api/uploads", uploadRoutes);
app.use("/api/farmers", farmerRoutes);
app.use("/api/crops", cropRoutes);
app.use("/api/farms", farmRoutes);
app.use("/api/associations", associationRoutes);
app.use("/api/users", userRoutes);
app.use("/api/roles", roleRoutes);
app.use("/api/equipments", equipmentRoutes);
app.use("/api/livestocks", livestockRoutes);
app.use("/api/requests", requestRoutes);
app.use("/api/cron", cronRoutes);
app.use("/api/reports", reportRoutes);
app.use("/api/analytics", analyticRoutes);
app.use("/api/notifications", notificationRoutes);
for (const type of ["municipalities", "barangays", "crops", "equipments", "animals", "breeds", "colors", "requestTitles", "reportTitles"]) {
  app.use(`/api/maintenance/${type}`, maintenanceRoutes(type));
}
app.use("/api/lookups", lookupRoutes);

app.use(errorHandler);

export default app;
