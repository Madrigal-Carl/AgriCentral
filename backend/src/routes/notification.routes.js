import express from "express";
import {
    getNotificationsHandler,
    getUnreadNotificationCountHandler,
    markNotificationReadHandler,
    markAllNotificationsReadHandler,
} from "../controllers/notification.controller.js";
import { getNotificationsQuerySchema, notificationIdParamSchema } from "../schemas/notification.schema.js";
import { authenticated } from "../middlewares/auth.middleware.js";
import { validate } from "../middlewares/validate.js";

const router = express.Router();

router.get("/", authenticated, validate({ query: getNotificationsQuerySchema }), getNotificationsHandler);
router.get("/unread-count", authenticated, getUnreadNotificationCountHandler);
// read-all is declared before /:id/read so it is never taken for an id.
router.patch("/read-all", authenticated, markAllNotificationsReadHandler);
router.patch("/:id/read", authenticated, validate({ params: notificationIdParamSchema }), markNotificationReadHandler);

export default router;
