import express from "express";
import {
    getAnalyticsHandler,
    getAnalyticsFarmersHandler,
    getOverviewHandler,
    exportAnalyticsPdfHandler,
    exportAnalyticsExcelHandler,
} from "../controllers/analytics.controller.js";
import {
    getAnalyticsQuerySchema,
    exportAnalyticsPdfQuerySchema,
    exportAnalyticsExcelQuerySchema,
    getAnalyticsFarmersQuerySchema,
} from "../schemas/analytics.schema.js";
import { authenticated, scopeByAssociationId } from "../middlewares/auth.middleware.js";
import { can } from "../middlewares/permission.middleware.js";
import { validate } from "../middlewares/validate.js";

const router = express.Router();

router.get("/overview", authenticated, can("dashboard.view"), scopeByAssociationId, getOverviewHandler);
router.get("/", authenticated, can("analytics.view"), validate({ query: getAnalyticsQuerySchema }), getAnalyticsHandler);
router.get("/farmers", authenticated, can("analytics.view"), validate({ query: getAnalyticsFarmersQuerySchema }), getAnalyticsFarmersHandler);
router.get("/export-pdf", authenticated, can("analytics.view"), validate({ query: exportAnalyticsPdfQuerySchema }), exportAnalyticsPdfHandler);
router.get("/export-excel", authenticated, can("analytics.view"), validate({ query: exportAnalyticsExcelQuerySchema }), exportAnalyticsExcelHandler);

export default router;
