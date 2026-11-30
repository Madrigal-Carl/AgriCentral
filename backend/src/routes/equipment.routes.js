import express from "express";
import { getEquipmentAvailabilityHandler } from "../controllers/availability.controller.js";
import {
    createEquipmentHandler,
    updateEquipmentHandler,
    deleteEquipmentHandler,
    restoreEquipmentHandler,
    getEquipmentsHandler,
    getAvailableEquipmentsHandler,
} from "../controllers/equipment.controller.js";
import {
    createEquipmentSchema,
    updateEquipmentSchema,
    equipmentIdParamSchema,
    getEquipmentsQuerySchema,
} from "../schemas/equipment.schema.js";
import { authenticated, scopeByAssociationId, farOwns, pinFarAssociation } from "../middlewares/auth.middleware.js";
import { can } from "../middlewares/permission.middleware.js";
import { validate } from "../middlewares/validate.js";
import Equipment from "../models/equipment.model.js";

const router = express.Router();
const params = equipmentIdParamSchema;

router.get("/availability", authenticated, can("requests.create"), getEquipmentAvailabilityHandler);
router.get("/", authenticated, can("equipments.view"), scopeByAssociationId, validate({ query: getEquipmentsQuerySchema }), getEquipmentsHandler);
router.get("/available", authenticated, can("equipments.view"), getAvailableEquipmentsHandler);
router.post("/", authenticated, can("equipments.manage"), validate({ body: createEquipmentSchema }), createEquipmentHandler);
router.patch("/:id", authenticated, can("equipments.update"), validate({ params, body: updateEquipmentSchema }), farOwns(Equipment), pinFarAssociation, updateEquipmentHandler);
router.delete("/:id", authenticated, can("equipments.manage"), validate({ params }), deleteEquipmentHandler);
router.post("/:id/restore", authenticated, can("equipments.manage"), validate({ params }), restoreEquipmentHandler);

export default router;
