import express from "express";
import {
    createFarmerHandler,
    updateFarmerHandler,
    deleteFarmerHandler,
    restoreFarmerHandler,
    getFarmersHandler,
    getFarmersByAssociationIdHandler,
    getCropsByFarmerIdHandler,
} from "../controllers/farmer.controller.js";
import {
    createFarmerSchema,
    updateFarmerSchema,
    farmerIdParamSchema,
    farmerAssociationIdParamSchema,
    getFarmersQuerySchema,
} from "../schemas/farmer.schema.js";
import { authenticated, scopeByAssociationId, farOwns, farOwnsAssociationParam, pinFarAssociation } from "../middlewares/auth.middleware.js";
import { can } from "../middlewares/permission.middleware.js";
import { validate } from "../middlewares/validate.js";
import Farmer from "../models/farmer.model.js";

const router = express.Router();
const params = farmerIdParamSchema;

router.use(authenticated, can("farmers.manage"));
router.get("/", scopeByAssociationId, validate({ query: getFarmersQuerySchema }), getFarmersHandler);
router.get("/:associationId", validate({ params: farmerAssociationIdParamSchema }), farOwnsAssociationParam, getFarmersByAssociationIdHandler);
router.get("/:id/crops", validate({ params }), farOwns(Farmer), getCropsByFarmerIdHandler);
router.post("/", validate({ body: createFarmerSchema }), pinFarAssociation, createFarmerHandler);
router.patch("/:id", validate({ params, body: updateFarmerSchema }), farOwns(Farmer), pinFarAssociation, updateFarmerHandler);
router.delete("/:id", validate({ params }), farOwns(Farmer), deleteFarmerHandler);
router.post("/:id/restore", validate({ params }), farOwns(Farmer), restoreFarmerHandler);

export default router;
