import Permission from "../models/permission.model.js";
import Role from "../models/role.model.js";
import { PERMISSIONS, ROLE_LABELS, ROLE_PERMISSIONS, LOCKED_PERMISSIONS } from "../constants/permissions.js";

// Role slug → permission slugs, read from Mongo and kept in memory.
// shortcut: per-process cache; with several server instances an edit reaches the others within TTL_MS.
const TTL_MS = 60_000;
let cache = null;
let loadedAt = 0;

async function rolePermissions() {
    if (!cache || Date.now() - loadedAt > TTL_MS) {
        const roles = await Role.find({}, { slug: 1, permissions: 1 }).lean();
        cache = new Map(roles.map((r) => [r.slug, r.permissions]));
        loadedAt = Date.now();
    }
    return cache;
}

export const clearPermissionCache = () => {
    cache = null;
};

/** Permission slugs a role holds. */
export const permissionsFor = async (role) => (await rolePermissions()).get(role) ?? [];

const httpError = (statusCode, message) => Object.assign(new Error(message), { statusCode });

/**
 * Runs on every start: permission names follow the code, and a missing role is created with its
 * default permissions. Existing roles keep what admins set on screen.
 */
export async function syncRolesAndPermissions() {
    const known = Object.keys(PERMISSIONS);
    await Permission.bulkWrite(
        Object.entries(PERMISSIONS).map(([slug, p]) => ({
            updateOne: { filter: { slug }, update: { $set: { slug, ...p } }, upsert: true },
        })),
    );
    await Permission.deleteMany({ slug: { $nin: known } });
    await Role.bulkWrite(
        Object.entries(ROLE_PERMISSIONS).map(([slug, permissions]) => ({
            updateOne: {
                filter: { slug },
                update: { $set: { name: ROLE_LABELS[slug] }, $setOnInsert: { permissions } },
                upsert: true,
            },
        })),
    );
    // Permissions removed from the code drop out of every role; locked ones are always held.
    await Role.updateMany({}, { $pull: { permissions: { $nin: known } } });
    for (const [slug, locked] of Object.entries(LOCKED_PERMISSIONS)) {
        await Role.updateOne({ slug }, { $addToSet: { permissions: { $each: locked } } });
    }
    clearPermissionCache();
}

const withLocked = (role) => ({ ...role, locked: LOCKED_PERMISSIONS[role.slug] ?? [] });

/** Roles (in ROLE_LABELS order) and every permission (in PERMISSIONS order), for the admin page. */
export async function listRolesAndPermissions() {
    const roleOrder = Object.keys(ROLE_LABELS);
    const permissionOrder = Object.keys(PERMISSIONS);
    const [roles, permissions] = await Promise.all([
        Role.find({}, { slug: 1, name: 1, permissions: 1 }).lean(),
        Permission.find({}, { slug: 1, name: 1, group: 1 }).lean(),
    ]);
    roles.sort((a, b) => roleOrder.indexOf(a.slug) - roleOrder.indexOf(b.slug));
    permissions.sort((a, b) => permissionOrder.indexOf(a.slug) - permissionOrder.indexOf(b.slug));
    return { roles: roles.map(withLocked), permissions };
}

/** Replace a role's permissions. Unknown slugs are rejected; locked ones can't be removed. */
export async function updateRolePermissions(slug, permissions) {
    const unknown = permissions.find((p) => !PERMISSIONS[p]);
    if (unknown) throw httpError(400, `Unknown permission: ${unknown}`);
    const missingLocked = (LOCKED_PERMISSIONS[slug] ?? []).find((p) => !permissions.includes(p));
    if (missingLocked) {
        throw httpError(400, `The ${ROLE_LABELS[slug]} role must keep "${PERMISSIONS[missingLocked].name}"`);
    }
    const role = await Role.findOneAndUpdate(
        { slug },
        { $set: { permissions: [...new Set(permissions)] } },
        { new: true, projection: { slug: 1, name: 1, permissions: 1 } },
    ).lean();
    if (!role) throw httpError(404, "Role not found");
    clearPermissionCache();
    return withLocked(role);
}
