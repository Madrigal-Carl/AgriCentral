import { archivedQuery } from "./common.schema.js";
import { z } from "zod";
import { phoneRule } from "./rules.js";

const ROLES = ["far", "aew", "coordinator", "governor", "head", "admin"];

export const createUserSchema = z.object({
    fullname: z
        .string()
        .trim()
        .min(2, "Full name must be at least 2 characters")
        .max(100, "Full name must not exceed 100 characters")
        .optional(),
    email: z
        .string({ required_error: "Email is required" })
        .trim()
        .toLowerCase()
        .email("Invalid email format"),
    password: z
        .string({ required_error: "Password is required" })
        .min(6, "Password must be at least 6 characters"),
    contactNumber: phoneRule,
    role: z.enum(ROLES).optional().default("far"),
    isVerified: z.boolean().optional(),
    association: z
        .string()
        .regex(/^[0-9a-fA-F]{24}$/, "Invalid association id")
        .optional(),
});

// IMPORTANT: build this from a version of the schema with NO defaults.
// createUserSchema.partial() only makes fields optional to omit — it does
// NOT clear a .default() already attached to a field. Since `role` has
// .default("far"), any partial/update payload that omits `role` would
// otherwise get `role: "far"` silently injected by Zod, which then makes
// the service think the role changed and wipes the user's association.
const updateableFields = createUserSchema.innerType
    ? createUserSchema // fallback, shouldn't hit
    : createUserSchema;

export const updateUserSchema = z
    .object({
        fullname: z
            .string()
            .trim()
            .min(2, "Full name must be at least 2 characters")
            .max(100, "Full name must not exceed 100 characters")
            .optional(),
        email: z
            .string()
            .trim()
            .toLowerCase()
            .email("Invalid email format")
            .optional(),
        password: z
            .string()
            .min(6, "Password must be at least 6 characters")
            .optional(),
        // Required when users change their own password (checked in updateUser).
        currentPassword: z.string().optional(),
        contactNumber: phoneRule.optional(),
        role: z.enum(ROLES).optional(), // no default here
        isVerified: z.boolean().optional(),
        association: z
            .string()
            .regex(/^[0-9a-fA-F]{24}$/, "Invalid association id")
            .optional(),
    })
    .refine((data) => Object.keys(data).length > 0, {
        message: "At least one field must be provided",
    });

export const userIdParamSchema = z.object({
    id: z.string().regex(/^[0-9a-fA-F]{24}$/, "Invalid user id"),
});

// Denying a FAR sign-up: the reason is emailed to them.
export const denyUserSchema = z.object({
    reason: z
        .string("Enter the reason for denial")
        .trim()
        .min(5, "Reason must be at least 5 characters")
        .max(500, "Reason must not exceed 500 characters"),
});

export const getUsersQuerySchema = z.object({
    archived: archivedQuery,
    id: z.string().regex(/^[0-9a-fA-F]{24}$/, "Invalid user id").optional(), // notification links (?view=)
    role: z.enum(ROLES).optional(),
    search: z.string().trim().min(1).max(100).optional(),
    all: z
        .enum(["true", "false"])
        .optional()
        .transform((v) => v === "true"),
    page: z.coerce.number().int().positive().optional().default(1),
    limit: z.coerce.number().int().positive().optional().default(10),
});