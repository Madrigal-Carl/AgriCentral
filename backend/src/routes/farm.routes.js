import express from "express";
import {
    createFarmHandler,
    updateFarmHandler,
    deleteFarmHandler,
    restoreFarmHandler,
    getFarmsHandler,
    getFarmMapHandler,
} from "../controllers/farm.controller.js";
import {
    createFarmSchema,
    updateFarmSchema,
    farmIdParamSchema,
    getFarmsQuerySchema,
} from "../schemas/farm.schema.js";
import { authenticated, scopeByAssociationId, farOwns } from "../middlewares/auth.middleware.js";
import { can } from "../middlewares/permission.middleware.js";
import { validate } from "../middlewares/validate.js";
import Farm from "../models/farm.model.js";

const router = express.Router();
const params = farmIdParamSchema;

router.get("/map", authenticated, can("map.view"), scopeByAssociationId, validate({ query: getFarmsQuerySchema }), getFarmMapHandler);
router.get("/", authenticated, can("farms.view"), scopeByAssociationId, validate({ query: getFarmsQuerySchema }), getFarmsHandler);
router.post("/", authenticated, can("farms.manage"), validate({ body: createFarmSchema }), createFarmHandler);
router.patch("/:id", authenticated, can("farms.manage"), validate({ params, body: updateFarmSchema }), farOwns(Farm), updateFarmHandler);
router.delete("/:id", authenticated, can("farms.manage"), validate({ params }), farOwns(Farm), deleteFarmHandler);
router.post("/:id/restore", authenticated, can("farms.manage"), validate({ params }), farOwns(Farm), restoreFarmHandler);

export default router;
