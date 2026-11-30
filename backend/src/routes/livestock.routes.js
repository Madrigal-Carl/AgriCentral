import express from "express";
import { getLivestockAvailabilityHandler } from "../controllers/availability.controller.js";
import {
    createLivestockHandler,
    updateLivestockHandler,
    deleteLivestockHandler,
    restoreLivestockHandler,
    getLivestocksHandler,
    getAvailableLivestocksHandler,
    getLivestockHandler,
    getLivestockMothersHandler,
} from "../controllers/livestock.controller.js";
import {
    createLivestockSchema,
    updateLivestockSchema,
    livestockIdParamSchema,
    getLivestocksQuerySchema,
    getLivestockMothersQuerySchema,
} from "../schemas/livestock.schema.js";
import { authenticated, scopeByAssociationId, farOwns, pinFarAssociation } from "../middlewares/auth.middleware.js";
import { can } from "../middlewares/permission.middleware.js";
import { validate } from "../middlewares/validate.js";
import Livestock from "../models/livestock.model.js";

const router = express.Router();
const params = livestockIdParamSchema;

router.get("/availability", authenticated, can("requests.create"), getLivestockAvailabilityHandler);
router.get("/", authenticated, can("livestocks.view"), scopeByAssociationId, validate({ query: getLivestocksQuerySchema }), getLivestocksHandler);
router.get("/available", authenticated, can("livestocks.view"), getAvailableLivestocksHandler);
router.get("/mothers", authenticated, can("livestocks.view"), scopeByAssociationId, validate({ query: getLivestockMothersQuerySchema }), getLivestockMothersHandler);
router.get("/:id", authenticated, can("livestocks.view"), validate({ params }), farOwns(Livestock), getLivestockHandler);
router.post("/", authenticated, can("livestocks.manage"), validate({ body: createLivestockSchema }), createLivestockHandler);
router.patch("/:id", authenticated, can("livestocks.update"), validate({ params, body: updateLivestockSchema }), farOwns(Livestock), pinFarAssociation, updateLivestockHandler);
router.delete("/:id", authenticated, can("livestocks.manage"), validate({ params }), deleteLivestockHandler);
router.post("/:id/restore", authenticated, can("livestocks.manage"), validate({ params }), restoreLivestockHandler);

export default router;
