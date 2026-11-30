import express from "express";
import { authenticated } from "../middlewares/auth.middleware.js";
import { can } from "../middlewares/permission.middleware.js";
import { validate } from "../middlewares/validate.js";
import { maintenanceSchemas, maintenanceQuerySchema, maintenanceIdSchema, lookupQuerySchema } from "../schemas/maintenance.schema.js";
import { maintenanceListHandler, maintenanceUsageHandler, maintenanceSaveHandler, maintenanceArchiveHandler, lookupHandler } from "../controllers/maintenance.controller.js";

const updateSchema = (type) =>
    maintenanceSchemas[type].partial().refine((value) => Object.keys(value).length > 0, "At least one field must be provided");

export function maintenanceRoutes(type) {
    const router = express.Router();
    const params = maintenanceIdSchema;
    router.use(authenticated, can("maintenance.manage"));
    router.get("/", validate({ query: maintenanceQuerySchema }), maintenanceListHandler(type));
    router.get("/:id/usage", validate({ params }), maintenanceUsageHandler(type));
    router.post("/", validate({ body: maintenanceSchemas[type] }), maintenanceSaveHandler(type));
    router.patch("/:id", validate({ params, body: updateSchema(type) }), maintenanceSaveHandler(type));
    router.delete("/:id", validate({ params }), maintenanceArchiveHandler(type));
    router.patch("/:id/restore", validate({ params }), maintenanceArchiveHandler(type, true));
    return router;
}

export const lookupRoutes = express.Router();
lookupRoutes.get("/", authenticated, can("dashboard.view"), validate({ query: lookupQuerySchema }), lookupHandler);
