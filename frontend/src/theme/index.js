import { useLayoutEffect } from "react";
import { create } from "zustand";

// "light" | "dark". Only the dashboard follows it: the landing, auth and sign-up terms pages are always light.
// index.html applies it before React loads on dashboard URLs, so there is no flash.
const STORAGE_KEY = "agricentral.theme";

const read = () => {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved === "light" || saved === "dark") return saved;
  } catch {
    // Storage blocked: fall back to the system setting.
  }
  return window.matchMedia?.("(prefers-color-scheme: dark)").matches ? "dark" : "light";
};

const apply = (theme) => document.documentElement.classList.toggle("dark", theme === "dark");

export const useThemeStore = create((set) => ({
  theme: read(),
  setTheme: (theme) => {
    try {
      localStorage.setItem(STORAGE_KEY, theme);
    } catch {
      // Private mode: the choice lasts for this visit only.
    }
    set({ theme });
  },
}));

/** Turns the saved theme on while the dashboard layout is mounted, and back to light when it leaves. */
export function useDashboardTheme() {
  const theme = useThemeStore((s) => s.theme);
  useLayoutEffect(() => {
    apply(theme);
    return () => apply("light");
  }, [theme]);
}
