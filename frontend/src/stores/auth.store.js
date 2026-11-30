import { TERMS_REQUIRED_EVENT } from "@/api/axios";
import { create } from "zustand";

import {
  loginUser,
  registerUser,
  logoutUser,
  getMe,
} from "@/services/auth.service";
import { queryClient } from "@/utils/queryClient";

const useAuthStore = create((set, get) => ({
  user: null,
  // From /auth/me: the permission slugs the user's role holds, a FAR's association, and the terms gate.
  permissions: [],
  association: null,
  mustAcceptTerms: false,
  loading: true,

  fetchCurrentUser: async () => {
    try {
      const response = await getMe();
      set({
        user: response.user,
        permissions: response.permissions ?? [],
        association: response.association ?? null,
        mustAcceptTerms: Boolean(response.mustAcceptTerms),
      });
    } catch {
      set({ user: null, permissions: [], association: null, mustAcceptTerms: false });
    } finally {
      set({ loading: false });
    }
  },

  login: async (credentials) => {
    const response = await loginUser(credentials);
    set({ user: response.user });
    await get().fetchCurrentUser(); // the full session: permissions, association
    return response;
  },

  register: async (userData) => {
    const response = await registerUser(userData);
    return response;
  },

  logout: async () => {
    await logoutUser();
    set({ user: null, permissions: [], association: null, mustAcceptTerms: false });
    queryClient.clear();
  },

  getInitial: () => {
    const user = get().user;
    if (!user) return "";

    const name = user.fullname?.trim();
    if (name) return name.charAt(0).toUpperCase();

    const email = user.email?.trim();
    return email ? email.charAt(0).toUpperCase() : "";
  },
}));

// A request refused for unaccepted terms (e.g. the terms changed mid-session) brings the terms back up.
window.addEventListener(TERMS_REQUIRED_EVENT, () => {
  if (useAuthStore.getState().user) useAuthStore.setState({ mustAcceptTerms: true });
});

export default useAuthStore;