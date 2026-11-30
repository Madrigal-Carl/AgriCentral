import api from "@/api/axios";

/** { roles: [{ slug, name, permissions, locked }], permissions: [{ slug, name, group }] } */
export async function getRoles() {
    const response = await api.get("/roles");
    return response.data;
}

export async function updateRolePermissions(slug, permissions) {
    const response = await api.put(`/roles/${slug}`, { permissions });
    return response.data;
}
