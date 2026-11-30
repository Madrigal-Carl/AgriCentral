import express from "express";
import { z } from "zod";
import { ROLES } from "../constants/permissions.js";
import { authenticated } from "../middlewares/auth.middleware.js";
import { can } from "../middlewares/permission.middleware.js";
import { validate } from "../middlewares/validate.js";
import { listRolesAndPermissions, updateRolePermissions } from "../services/permission.service.js";
import { asyncHandler } from "../utils/asyncHandler.js";

const params = z.object({ slug: z.enum(Object.values(ROLES), "Unknown role") });
const body = z.object({ permissions: z.array(z.string("Invalid permission"), "Permissions must be a list") });

const router = express.Router();
router.use(authenticated, can("roles.manage"));
router.get("/", asyncHandler(async (_req, res) => res.json(await listRolesAndPermissions())));
router.put(
    "/:slug",
    validate({ params, body }),
    asyncHandler(async (req, res) => {
        const role = await updateRolePermissions(req.params.slug, req.body.permissions);
        res.json({ message: `${role.name} permissions saved`, role });
    }),
);

export default router;
