import express from "express";
import {
    createCropHandler,
    createFarmerOwnedCropHandler,
    updateCropHandler,
    deleteCropHandler,
    restoreCropHandler,
    getCropsHandler,
    distributeCropHandler,
} from "../controllers/crop.controller.js";
import {
    createCropSchema,
    createFarmerOwnedCropSchema,
    updateCropSchema,
    cropIdParamSchema,
    getCropsQuerySchema,
} from "../schemas/crop.schema.js";
import { authenticated, scopeByAssociationId } from "../middlewares/auth.middleware.js";
import { can } from "../middlewares/permission.middleware.js";
import { validate } from "../middlewares/validate.js";

const router = express.Router();
const params = cropIdParamSchema;

router.get("/", authenticated, can("crops.view"), scopeByAssociationId, validate({ query: getCropsQuerySchema }), getCropsHandler);
router.post("/", authenticated, can("crops.manage"), validate({ body: createCropSchema }), createCropHandler);
router.post("/farmer-owned", authenticated, can("crops.add_own"), validate({ body: createFarmerOwnedCropSchema }), createFarmerOwnedCropHandler);
router.patch("/:id/distribute", authenticated, can("crops.distribute"), validate({ params }), distributeCropHandler);
router.patch("/:id", authenticated, can("crops.manage"), validate({ params, body: updateCropSchema }), updateCropHandler);
router.delete("/:id", authenticated, can("crops.manage"), validate({ params }), deleteCropHandler);
router.post("/:id/restore", authenticated, can("crops.manage"), validate({ params }), restoreCropHandler);

export default router;
