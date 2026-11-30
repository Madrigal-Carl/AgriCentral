// Permission slug → display name and group (Laravel/Spatie style, mirrored from KapeKonek).
// Routes check slugs with `can()`, never role names. Copied into the `permissions` collection on every start
// (services/permission.service.js). frontend/src/constants/permissions.js maps pages to these slugs.
export const PERMISSIONS = {
    "dashboard.view": { name: "View the dashboard", group: "dashboard" },
    "analytics.view": { name: "View analytics", group: "analytics" },
    "map.view": { name: "View the farm map", group: "map" },
    "associations.view": { name: "View associations", group: "associations" },
    "associations.manage": { name: "Manage associations", group: "associations" },
    "farmers.manage": { name: "Manage farmers", group: "farmers" },
    "farms.view": { name: "View farms", group: "farms" },
    "farms.manage": { name: "Manage farms", group: "farms" },
    "crops.view": { name: "View crops", group: "crops" },
    "crops.manage": { name: "Manage crops", group: "crops" },
    "crops.add_own": { name: "Record farmer-owned crops", group: "crops" },
    "crops.distribute": { name: "Distribute crops", group: "crops" },
    "equipments.view": { name: "View equipment", group: "equipments" },
    "equipments.update": { name: "Update equipment", group: "equipments" },
    "equipments.manage": { name: "Manage equipment", group: "equipments" },
    "livestocks.view": { name: "View livestock", group: "livestocks" },
    "livestocks.update": { name: "Update livestock", group: "livestocks" },
    "livestocks.manage": { name: "Manage livestock", group: "livestocks" },
    "reports.view": { name: "View reports", group: "reports" },
    "reports.create": { name: "Submit reports", group: "reports" },
    "reports.review": { name: "Review reports", group: "reports" },
    "requests.view": { name: "View requests", group: "requests" },
    "requests.create": { name: "Submit requests", group: "requests" },
    "requests.review": { name: "Review requests", group: "requests" },
    "requests.revert": { name: "Revert request decisions", group: "requests" },
    "requests.release": { name: "Release requested items", group: "requests" },
    "users.manage": { name: "Manage users", group: "users" },
    "maintenance.manage": { name: "Manage maintenance lists", group: "maintenance" },
    "roles.manage": { name: "Manage roles and permissions", group: "users" },
};

export const ROLES = { FAR: "far", AEW: "aew", COORDINATOR: "coordinator", GOVERNOR: "governor", HEAD: "head", ADMIN: "admin" };

export const ROLE_LABELS = {
    far: "FAR",
    aew: "AEW",
    coordinator: "Coordinator",
    governor: "Governor",
    head: "Head",
    admin: "Admin",
};

const everyone = ["dashboard.view", "associations.view", "equipments.view", "reports.view"];

/**
 * Role slug → default permission slugs, copied into the `roles` collection only when a role is missing.
 * After that the database counts (edited on the Roles & Permissions page).
 * No super-admin: admin only holds what is listed.
 */
export const ROLE_PERMISSIONS = {
    far: [
        ...everyone, "map.view", "farmers.manage", "farms.view", "farms.manage", "crops.view", "crops.add_own",
        "equipments.update", "livestocks.view", "livestocks.update", "reports.create", "requests.view", "requests.create",
    ],
    aew: [
        ...everyone, "map.view", "associations.manage", "farmers.manage", "farms.view", "farms.manage", "crops.view",
        "crops.distribute", "livestocks.view", "reports.create", "reports.review",
    ],
    coordinator: [
        ...everyone, "analytics.view", "map.view", "associations.manage", "farmers.manage", "crops.view", "crops.manage",
        "equipments.update", "equipments.manage", "livestocks.view", "livestocks.update", "livestocks.manage",
        "reports.review", "requests.view", "requests.review", "requests.release",
    ],
    governor: [...everyone, "analytics.view", "requests.view", "requests.review", "requests.revert"],
    head: [
        ...everyone, "analytics.view", "map.view", "farms.view", "crops.view", "livestocks.view",
        "requests.view", "requests.review", "requests.revert",
    ],
    admin: [
        ...everyone, "map.view", "associations.manage", "farmers.manage", "farms.view", "farms.manage", "crops.view",
        "crops.manage", "equipments.update", "equipments.manage", "livestocks.view", "livestocks.update",
        "livestocks.manage", "requests.view", "users.manage", "maintenance.manage", "roles.manage",
    ],
};

/** Permissions a role can never lose, so admins can't lock themselves out of the Roles & Permissions page. */
export const LOCKED_PERMISSIONS = { admin: ["roles.manage", "users.manage"] };
