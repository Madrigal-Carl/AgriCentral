import express from "express";
import {
    createUserHandler,
    updateUserHandler,
    deleteUserHandler,
    restoreUserHandler,
    denyUserHandler,
    getUsersHandler,
} from "../controllers/user.controller.js";
import {
    createUserSchema,
    updateUserSchema,
    userIdParamSchema,
    denyUserSchema,
    getUsersQuerySchema,
} from "../schemas/user.schema.js";
import { authenticated, selfOrAdmin } from "../middlewares/auth.middleware.js";
import { can } from "../middlewares/permission.middleware.js";
import { validate } from "../middlewares/validate.js";

const router = express.Router();
const params = userIdParamSchema;

router.get("/", authenticated, can("users.manage"), validate({ query: getUsersQuerySchema }), getUsersHandler);
router.post("/", authenticated, can("users.manage"), validate({ body: createUserSchema }), createUserHandler);
// Scope rule, not a permission: anyone may edit their own account from Settings.
router.patch("/:id", authenticated, selfOrAdmin, validate({ params, body: updateUserSchema }), updateUserHandler);
router.delete("/:id", authenticated, can("users.manage"), validate({ params }), deleteUserHandler);
router.post("/:id/restore", authenticated, can("users.manage"), validate({ params }), restoreUserHandler);
// Pending FAR sign-ups only; removed for good so the email can register again.
router.post("/:id/deny", authenticated, can("users.manage"), validate({ params, body: denyUserSchema }), denyUserHandler);

export default router;
