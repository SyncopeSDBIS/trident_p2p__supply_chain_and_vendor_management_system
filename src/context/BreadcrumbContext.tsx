import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import {
  DynamicBreadcrumbMeta,
  PinnedBookmark,
} from "@/models/breadcrumb.models";

const PINS_STORAGE_KEY = "trident_pinned_routes";

function loadInitialPins(): PinnedBookmark[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(PINS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export interface BreadcrumbContextValue {
  dynamicMeta: DynamicBreadcrumbMeta;
  setDynamicMeta: (meta: DynamicBreadcrumbMeta) => void;
  clearDynamicMeta: () => void;
  preservedQueries: Record<string, string>;
  rememberQueryForPath: (pathname: string, search: string) => void;
  getPreservedHref: (pathname: string) => string;
  pins: PinnedBookmark[];
  isPinned: (pathWithSearch: string) => boolean;
  togglePin: (bookmark: Omit<PinnedBookmark, "id">) => void;
  removePin: (id: string) => void;
}

export const BreadcrumbContext = createContext<BreadcrumbContextValue | null>(null);

export function BreadcrumbProvider({ children }: { children: React.ReactNode }) {
  const [dynamicMeta, setDynamicMetaState] = useState<DynamicBreadcrumbMeta>({});
  const [preservedQueries, setPreservedQueries] = useState<Record<string, string>>({});
  const [pins, setPins] = useState<PinnedBookmark[]>(loadInitialPins);

  const setDynamicMeta = useCallback((meta: DynamicBreadcrumbMeta) => {
    setDynamicMetaState(meta);
  }, []);

  const clearDynamicMeta = useCallback(() => {
    setDynamicMetaState({});
  }, []);

  const rememberQueryForPath = useCallback((pathname: string, search: string) => {
    setPreservedQueries((prev) => {
      if (prev[pathname] === search) return prev;
      return { ...prev, [pathname]: search };
    });
  }, []);

  const getPreservedHref = useCallback(
    (pathname: string) => {
      const saved = preservedQueries[pathname];
      return saved ? `${pathname}${saved}` : pathname;
    },
    [preservedQueries]
  );

  const isPinned = useCallback(
    (pathWithSearch: string) => pins.some((p) => `${p.path}${p.search || ""}` === pathWithSearch),
    [pins]
  );

  const togglePin = useCallback((bookmark: Omit<PinnedBookmark, "id">) => {
    const key = `${bookmark.path}${bookmark.search || ""}`;
    setPins((prev) => {
      const exists = prev.some((p) => `${p.path}${p.search || ""}` === key);
      const next = exists
        ? prev.filter((p) => `${p.path}${p.search || ""}` !== key)
        : [{ ...bookmark, id: key }, ...prev].slice(0, 12);
      try {
        localStorage.setItem(PINS_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // storage quota fallback
      }
      return next;
    });
  }, []);

  const removePin = useCallback((id: string) => {
    setPins((prev) => {
      const next = prev.filter((p) => p.id !== id);
      try {
        localStorage.setItem(PINS_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  }, []);

  const value = useMemo<BreadcrumbContextValue>(
    () => ({
      dynamicMeta,
      setDynamicMeta,
      clearDynamicMeta,
      preservedQueries,
      rememberQueryForPath,
      getPreservedHref,
      pins,
      isPinned,
      togglePin,
      removePin,
    }),
    [
      dynamicMeta,
      setDynamicMeta,
      clearDynamicMeta,
      preservedQueries,
      rememberQueryForPath,
      getPreservedHref,
      pins,
      isPinned,
      togglePin,
      removePin,
    ]
  );

  return (
    <BreadcrumbContext.Provider value={value}>
      {children}
    </BreadcrumbContext.Provider>
  );
}

export function useBreadcrumbContext(): BreadcrumbContextValue {
  const ctx = useContext(BreadcrumbContext);
  if (!ctx) {
    throw new Error("useBreadcrumbContext must be used within a BreadcrumbProvider");
  }
  return ctx;
}

/**
 * Declarative hook for any page to push dynamic label, status pill,
 * entity prev/next siblings, HATEOAS trail, or copy value into the BreadcrumbsBar.
 */
export function useSetBreadcrumbMeta(meta: DynamicBreadcrumbMeta, deps: React.DependencyList) {
  const { setDynamicMeta, clearDynamicMeta } = useBreadcrumbContext();

  useEffect(() => {
    setDynamicMeta(meta);
    return () => {
      clearDynamicMeta();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
}
