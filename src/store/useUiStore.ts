import { create } from "zustand";

export type ThemeMode = "light" | "dark";
export type NavLayoutMode = "sidebar" | "megamenu";

export type ToastVariant = "info" | "success" | "error";

export interface TridentToastItem {
  id: string;
  title: string;
  description?: string;
  variant: ToastVariant;
  actionLabel?: string;
  actionHref?: string;
}

export interface ToastInput {
  title: string;
  description?: string;
  variant?: ToastVariant;
  actionLabel?: string;
  actionHref?: string;
}

const getInitialTheme = (): ThemeMode => {
  if (typeof window === "undefined") return "light";
  const stored = localStorage.getItem("trident_theme");
  return stored === "dark" ? "dark" : "light";
};

const getInitialSidebarCollapsed = (): boolean => {
  if (typeof window === "undefined") return false;
  return localStorage.getItem("trident_sidebar_collapsed") === "true";
};

const getInitialNavLayout = (): NavLayoutMode => {
  if (typeof window === "undefined") return "sidebar";
  const stored = localStorage.getItem("trident_nav_layout");
  return stored === "megamenu" ? "megamenu" : "sidebar";
};

interface UiState {
  tableDensity: "compact" | "normal";
  setTableDensity: (density: "compact" | "normal") => void;
  sidebarCollapsed: boolean;
  toggleSidebar: () => void;
  setSidebarCollapsed: (collapsed: boolean) => void;
  mobileNavOpen: boolean;
  setMobileNavOpen: (open: boolean) => void;
  theme: ThemeMode;
  toggleTheme: () => void;
  setTheme: (theme: ThemeMode) => void;
  navLayout: NavLayoutMode;
  setNavLayout: (layout: NavLayoutMode) => void;
  toggleNavLayout: () => void;
  commandPaletteOpen: boolean;
  setCommandPaletteOpen: (open: boolean) => void;
  toasts: TridentToastItem[];
  pushToast: (toast: ToastInput) => string;
  dismissToast: (id: string) => void;
}

export const useUiStore = create<UiState>((set) => ({
  tableDensity: "compact",
  setTableDensity: (density) => set({ tableDensity: density }),
  sidebarCollapsed: getInitialSidebarCollapsed(),
  toggleSidebar: () =>
    set((state) => {
      const next = !state.sidebarCollapsed;
      if (typeof window !== "undefined") {
        localStorage.setItem("trident_sidebar_collapsed", String(next));
      }
      return { sidebarCollapsed: next };
    }),
  setSidebarCollapsed: (collapsed) => {
    if (typeof window !== "undefined") {
      localStorage.setItem("trident_sidebar_collapsed", String(collapsed));
    }
    set({ sidebarCollapsed: collapsed });
  },
  mobileNavOpen: false,
  setMobileNavOpen: (open) => set({ mobileNavOpen: open }),
  theme: getInitialTheme(),
  toggleTheme: () =>
    set((state) => {
      const next: ThemeMode = state.theme === "dark" ? "light" : "dark";
      if (typeof window !== "undefined") {
        localStorage.setItem("trident_theme", next);
      }
      return { theme: next };
    }),
  setTheme: (theme) => {
    if (typeof window !== "undefined") {
      localStorage.setItem("trident_theme", theme);
    }
    set({ theme });
  },
  navLayout: getInitialNavLayout(),
  setNavLayout: (navLayout) => {
    if (typeof window !== "undefined") {
      localStorage.setItem("trident_nav_layout", navLayout);
    }
    set({ navLayout });
  },
  toggleNavLayout: () =>
    set((state) => {
      const next: NavLayoutMode = state.navLayout === "sidebar" ? "megamenu" : "sidebar";
      if (typeof window !== "undefined") {
        localStorage.setItem("trident_nav_layout", next);
      }
      return { navLayout: next };
    }),
  commandPaletteOpen: false,
  setCommandPaletteOpen: (open) => set({ commandPaletteOpen: open }),
  toasts: [],
  pushToast: (toast) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    const nextItem: TridentToastItem = {
      id,
      title: toast.title,
      description: toast.description,
      variant: toast.variant ?? "info",
      actionLabel: toast.actionLabel,
      actionHref: toast.actionHref,
    };
    set((state) => ({
      toasts: [...state.toasts.slice(-3), nextItem],
    }));
    return id;
  },
  dismissToast: (id) =>
    set((state) => ({
      toasts: state.toasts.filter((t) => t.id !== id),
    })),
}));
