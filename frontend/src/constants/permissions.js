import { useMemo } from "react";
import useAuthStore from "@/stores/auth.store";

// Page capability → permission slug (backend constants/permissions.js holds the role → slug map and enforces it).
// Restoring an archived record needs the same permission as archiving it.
const CAPABILITY_SLUGS = {
    maintenance: { view: "maintenance.manage", add: "maintenance.manage", edit: "maintenance.manage", delete: "maintenance.manage", restore: "maintenance.manage" },
    farmers: { view: "farmers.manage", add: "farmers.manage", edit: "farmers.manage", delete: "farmers.manage", restore: "farmers.manage" },
    farms: { view: "farms.view", add: "farms.manage", edit: "farms.manage", delete: "farms.manage", restore: "farms.manage" },
    equipments: { view: "equipments.view", add: "equipments.manage", edit: "equipments.update", delete: "equipments.manage", restore: "equipments.manage" },
    livestocks: { view: "livestocks.view", add: "livestocks.manage", edit: "livestocks.update", delete: "livestocks.manage", restore: "livestocks.manage" },
    requests: { view: "requests.view", add: "requests.create", edit: "requests.create", delete: "requests.create", restore: "requests.create", review: "requests.review" },
    reports: { view: "reports.view", add: "reports.create", edit: "reports.create", delete: "reports.create", restore: "reports.create", review: "reports.review" },
    crops: { view: "crops.view", add: "crops.manage", edit: "crops.manage", delete: "crops.manage", restore: "crops.manage", distribute: "crops.distribute" },
    associations: { view: "associations.view", add: "associations.manage", edit: "associations.manage", delete: "associations.manage", restore: "associations.manage" },
    users: { view: "users.manage", add: "users.manage", edit: "users.manage", delete: "users.manage" },
};

export function getCapabilities(resource, permissions = []) {
    const slugs = CAPABILITY_SLUGS[resource] ?? {};
    return Object.fromEntries(Object.entries(slugs).map(([capability, slug]) => [capability, permissions.includes(slug)]));
}

/** { view, add, edit, delete, restore?, review?, distribute? } for the signed-in user on a page. */
export function usePermissions(resource) {
    const permissions = useAuthStore((state) => state.permissions);
    return useMemo(() => getCapabilities(resource, permissions), [resource, permissions]);
}

// Last path segment of a sidebar page → the permission it needs (pages not listed, like Settings, always show).
export const PAGE_PERMISSIONS = {
    overview: "dashboard.view",
    analytics: "analytics.view",
    "farm-maps": "map.view",
    associations: "associations.view",
    farmers: "farmers.manage",
    farms: "farms.view",
    crops: "crops.view",
    equipments: "equipments.view",
    livestocks: "livestocks.view",
    reports: "reports.view",
    requests: "requests.view",
    users: "users.manage",
    maintenance: "maintenance.manage",
    roles: "roles.manage",
};

/** Can a user with these permissions open the page at `to`? */
export const canOpenPage = (to, permissions = []) => {
    const needed = PAGE_PERMISSIONS[to.split("/").pop()];
    return !needed || permissions.includes(needed);
};
