import express from "express";
import {
    createAssociationHandler,
    updateAssociationHandler,
    deleteAssociationHandler,
    restoreAssociationHandler,
    getAssociationsHandler,
    getAvailableAssociationsHandler,
} from "../controllers/association.controller.js";
import {
    createAssociationSchema,
    updateAssociationSchema,
    associationIdParamSchema,
    getAssociationsQuerySchema,
    getAvailableAssociationsQuerySchema,
} from "../schemas/association.schema.js";
import { authenticated } from "../middlewares/auth.middleware.js";
import { can } from "../middlewares/permission.middleware.js";
import { validate } from "../middlewares/validate.js";

const router = express.Router();
const params = associationIdParamSchema;

router.get("/available", authenticated, can("associations.view"), validate({ query: getAvailableAssociationsQuerySchema }), getAvailableAssociationsHandler);
router.get("/", authenticated, can("associations.view"), validate({ query: getAssociationsQuerySchema }), getAssociationsHandler);
router.post("/", authenticated, can("associations.manage"), validate({ body: createAssociationSchema }), createAssociationHandler);
router.patch("/:id", authenticated, can("associations.manage"), validate({ params, body: updateAssociationSchema }), updateAssociationHandler);
router.delete("/:id", authenticated, can("associations.manage"), validate({ params }), deleteAssociationHandler);
router.post("/:id/restore", authenticated, can("associations.manage"), validate({ params }), restoreAssociationHandler);

export default router;
