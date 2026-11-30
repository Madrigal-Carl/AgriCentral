import express from "express";
import {
    createRequestHandler,
    updateRequestHandler,
    updateRequestApprovalHandler,
    revertRequestApprovalHandler,
    releaseRequestHandler,
    deleteRequestHandler,
    restoreRequestHandler,
    getRequestsHandler,
} from "../controllers/request.controller.js";
import {
    createRequestSchema,
    updateRequestSchema,
    updateRequestApprovalSchema,
    revertRequestApprovalSchema,
    releaseRequestSchema,
    requestIdParamSchema,
    getRequestsQuerySchema,
} from "../schemas/request.schema.js";
import { authenticated, scopeByAssociationId, scopeByApprovalStage } from "../middlewares/auth.middleware.js";
import { can } from "../middlewares/permission.middleware.js";
import { validate } from "../middlewares/validate.js";

const router = express.Router();
const params = requestIdParamSchema;

router.get("/", authenticated, can("requests.view"), scopeByAssociationId, scopeByApprovalStage, validate({ query: getRequestsQuerySchema }), getRequestsHandler);
router.post("/", authenticated, can("requests.create"), validate({ body: createRequestSchema }), createRequestHandler);
router.patch("/:id", authenticated, can("requests.create"), validate({ params, body: updateRequestSchema }), updateRequestHandler);
router.patch("/:id/approval", authenticated, can("requests.review"), validate({ params, body: updateRequestApprovalSchema }), updateRequestApprovalHandler);
router.patch("/:id/approval/revert", authenticated, can("requests.revert"), validate({ params, body: revertRequestApprovalSchema }), revertRequestApprovalHandler);
router.patch("/:id/release", authenticated, can("requests.release"), validate({ params, body: releaseRequestSchema }), releaseRequestHandler);
router.delete("/:id", authenticated, can("requests.create"), validate({ params }), deleteRequestHandler);
router.post("/:id/restore", authenticated, can("requests.create"), validate({ params }), restoreRequestHandler);

export default router;
