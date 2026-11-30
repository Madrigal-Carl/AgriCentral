import express from "express";
import {
    createReportHandler,
    updateReportHandler,
    updateReportApprovalHandler,
    deleteReportHandler,
    restoreReportHandler,
    getReportsHandler,
} from "../controllers/report.controller.js";
import {
    createReportSchema,
    updateReportSchema,
    updateReportApprovalSchema,
    reportIdParamSchema,
    getReportsQuerySchema,
} from "../schemas/report.schema.js";
import { authenticated, scopeReportsByRole } from "../middlewares/auth.middleware.js";
import { can } from "../middlewares/permission.middleware.js";
import { validate } from "../middlewares/validate.js";

const router = express.Router();
const params = reportIdParamSchema;

router.get("/", authenticated, can("reports.view"), scopeReportsByRole, validate({ query: getReportsQuerySchema }), getReportsHandler);
router.post("/", authenticated, can("reports.create"), validate({ body: createReportSchema }), createReportHandler);
router.patch("/:id", authenticated, can("reports.create"), validate({ params, body: updateReportSchema }), updateReportHandler);
router.patch("/:id/approval", authenticated, can("reports.review"), validate({ params, body: updateReportApprovalSchema }), updateReportApprovalHandler);
router.delete("/:id", authenticated, can("reports.create"), validate({ params }), deleteReportHandler);
router.post("/:id/restore", authenticated, can("reports.create"), validate({ params }), restoreReportHandler);

export default router;
