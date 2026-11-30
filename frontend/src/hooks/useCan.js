import useAuthStore from "@/stores/auth.store";

/** Does the signed-in user hold this permission slug (backend constants/permissions.js)? */
export function useCan(slug) {
    return useAuthStore((state) => state.permissions.includes(slug));
}
