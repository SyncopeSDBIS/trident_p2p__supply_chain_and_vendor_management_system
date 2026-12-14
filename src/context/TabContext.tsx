import React, { createContext, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { queryClient } from "@/lib/queryClient";
import { useUiStore } from "@/store/useUiStore";

export type TabFaviconState = "normal" | "processing" | "success" | "error";

export type TabSyncEventType = "LOGOUT" | "PAYMENT_SUCCEEDED" | "ORDER_UPDATED";

export interface TabSyncMessage {
  type: TabSyncEventType;
  payload?: Record<string, unknown>;
  timestamp: number;
}

const CHANNEL_NAME = "trident_tab_sync";
const BRAND_SUFFIX = "TRIDENT";
const DEFAULT_FAVICON_HREF = `${import.meta.env.BASE_URL}favicon.svg`;
const TRANSIENT_STATE_MS = 5000;

/**
 * Standalone multi-tab broadcast helper (safe to call from services like authService.logout).
 */
export function broadcastTabSyncEvent(
  type: TabSyncEventType,
  payload?: Record<string, unknown>
): void {
  if (typeof window === "undefined" || typeof BroadcastChannel === "undefined") {
    return;
  }
  try {
    const channel = new BroadcastChannel(CHANNEL_NAME);
    const msg: TabSyncMessage = { type, payload, timestamp: Date.now() };
    channel.postMessage(msg);
    channel.close();
  } catch {
    // Graceful no-op in restricted browser contexts
  }
}

function getOrCreateIconLink(): HTMLLinkElement | null {
  if (typeof document === "undefined") return null;
  let link = document.querySelector<HTMLLinkElement>("link[rel='icon']");
  if (!link) {
    link = document.createElement("link");
    link.rel = "icon";
    document.head.appendChild(link);
  }
  return link;
}

function setFaviconHref(href: string, type: string) {
  const link = getOrCreateIconLink();
  if (!link) return;
  link.type = type;
  link.href = href;
}

/**
 * Draws the exact Trident vector mark on a 64x64 offscreen canvas with optional
 * count badge, animated processing ring, success checkmark, or error exclamation.
 */
function renderCanvasFavicon(
  state: TabFaviconState,
  count: number,
  spinnerAngleRad: number
): string | null {
  if (typeof document === "undefined") return null;
  const canvas = document.createElement("canvas");
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;

  const prefersDark =
    typeof window !== "undefined" &&
    window.matchMedia &&
    window.matchMedia("(prefers-color-scheme: dark)").matches;

  ctx.clearRect(0, 0, 64, 64);

  // Draw Trident mark scaled from 220x260 into 64x64
  ctx.save();
  const scale = state === "processing" ? 0.165 : 0.21;
  const offsetX = (64 - 220 * scale) / 2;
  const offsetY = (64 - 260 * scale) / 2;
  ctx.translate(offsetX, offsetY);
  ctx.scale(scale, scale);
  ctx.fillStyle = prefersDark ? "#ffffff" : "#0f172a";

  const spear = new Path2D("M110 10 L138 76.7 L120 66 V248 H100 V66 L82 76.7 L110 10 Z");
  const leftArm = new Path2D("M88 214 L34 182 V60 L54 80 V171 L88 191 V214 Z");
  const rightArm = new Path2D("M132 214 L186 182 V60 L166 80 V171 L132 191 V214 Z");
  ctx.fill(spear);
  ctx.fill(leftArm);
  ctx.fill(rightArm);
  ctx.restore();

  if (state === "processing") {
    // Rotating amber ring around the trident
    ctx.save();
    ctx.beginPath();
    ctx.arc(32, 32, 27, 0, Math.PI * 2);
    ctx.strokeStyle = "rgba(245, 158, 11, 0.22)";
    ctx.lineWidth = 4.5;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(32, 32, 27, spinnerAngleRad, spinnerAngleRad + Math.PI * 1.15);
    ctx.strokeStyle = "#f59e0b";
    ctx.lineWidth = 4.5;
    ctx.lineCap = "round";
    ctx.stroke();
    ctx.restore();
    return canvas.toDataURL("image/png");
  }

  if (state === "success") {
    // Green circular badge (#10b981) with crisp white checkmark
    ctx.save();
    ctx.beginPath();
    ctx.arc(48, 16, 14, 0, Math.PI * 2);
    ctx.fillStyle = "#10b981";
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(41.5, 16);
    ctx.lineTo(46, 20.5);
    ctx.lineTo(54.5, 11.5);
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 3.2;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.stroke();
    ctx.restore();
    return canvas.toDataURL("image/png");
  }

  if (state === "error") {
    // Red circular badge (#ef4444) with white '!'
    ctx.save();
    ctx.beginPath();
    ctx.arc(48, 16, 14, 0, Math.PI * 2);
    ctx.fillStyle = "#ef4444";
    ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 19px Inter, system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("!", 48, 17);
    ctx.restore();
    return canvas.toDataURL("image/png");
  }

  if (count > 0) {
    // Red circular badge (#ef4444) with count (1-9 or 9+)
    const label = count > 9 ? "9+" : String(count);
    ctx.save();
    ctx.beginPath();
    ctx.arc(47, 16, 14.5, 0, Math.PI * 2);
    ctx.fillStyle = "#ef4444";
    ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.font =
      label.length > 1
        ? "bold 14px Inter, system-ui, sans-serif"
        : "bold 17px Inter, system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(label, 47, 17);
    ctx.restore();
    return canvas.toDataURL("image/png");
  }

  return null;
}

export interface TabContextValue {
  isTabVisible: boolean;
  hasUnsavedChanges: boolean;
  setHasUnsavedChanges: (dirty: boolean) => void;
  faviconState: TabFaviconState;
  setFaviconState: (state: TabFaviconState) => void;
  badgeCount: number;
  setBadgeCount: (count: number) => void;
  setPageTitle: (title: string) => void;
  setOverrideTitle: (title: string | null) => void;
  broadcastEvent: (type: TabSyncEventType, payload?: Record<string, unknown>) => void;
}

export const TabContext = createContext<TabContextValue | null>(null);

export function TabProvider({ children }: { children: React.ReactNode }) {
  const pushToast = useUiStore((s) => s.pushToast);

  const [isTabVisible, setIsTabVisible] = useState<boolean>(
    typeof document !== "undefined" ? !document.hidden : true
  );
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [faviconState, setFaviconStateInternal] = useState<TabFaviconState>("normal");
  const [badgeCount, setBadgeCount] = useState(0);
  const [pageTitle, setPageTitle] = useState("Command Center");
  const [overrideTitle, setOverrideTitle] = useState<string | null>(null);

  const transientTimerRef = useRef<number | null>(null);

  const setFaviconState = useCallback((next: TabFaviconState) => {
    if (transientTimerRef.current !== null) {
      window.clearTimeout(transientTimerRef.current);
      transientTimerRef.current = null;
    }
    setFaviconStateInternal(next);
    if (next === "success" || next === "error") {
      transientTimerRef.current = window.setTimeout(() => {
        setFaviconStateInternal("normal");
        transientTimerRef.current = null;
      }, TRANSIENT_STATE_MS);
    }
  }, []);

  useEffect(() => {
    return () => {
      if (transientTimerRef.current !== null) {
        window.clearTimeout(transientTimerRef.current);
      }
    };
  }, []);

  // 1. Page Visibility API (visibilitychange)
  useEffect(() => {
    const handleVisibilityChange = () => {
      setIsTabVisible(!document.hidden);
    };
    document.addEventListener("visibilitychange", handleVisibilityChange);
    return () => document.removeEventListener("visibilitychange", handleVisibilityChange);
  }, []);

  // 2. Unsaved changes protection (beforeunload)
  useEffect(() => {
    if (!hasUnsavedChanges) return;
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, [hasUnsavedChanges]);

  // 3. Dynamic document.title orchestration
  useEffect(() => {
    let computed: string;
    if (!isTabVisible && (faviconState === "processing" || hasUnsavedChanges)) {
      computed = `⚠ Acțiune în așteptare | ${BRAND_SUFFIX}`;
    } else if (faviconState === "processing") {
      computed = `Procesare plată... | ${BRAND_SUFFIX}`;
    } else if (faviconState === "success") {
      computed = `Plată confirmată ✓ | ${BRAND_SUFFIX}`;
    } else if (faviconState === "error") {
      computed = `Eroare plată | ${BRAND_SUFFIX}`;
    } else {
      const activeTitle = overrideTitle || pageTitle || "Supply Chain Enterprise";
      const dirtyPrefix = hasUnsavedChanges ? "• " : "";
      computed = `${dirtyPrefix}${activeTitle} | ${BRAND_SUFFIX}`;
    }
    document.title = computed;
  }, [isTabVisible, faviconState, hasUnsavedChanges, overrideTitle, pageTitle]);

  // 4. Dynamic <canvas> Favicon (normal SVG, badge count, processing spinner, success, error)
  useEffect(() => {
    if (faviconState === "normal" && badgeCount <= 0) {
      setFaviconHref(DEFAULT_FAVICON_HREF, "image/svg+xml");
      return;
    }

    if (faviconState === "processing") {
      let angle = 0;
      const drawFrame = () => {
        angle = (angle + 0.35) % (Math.PI * 2);
        const url = renderCanvasFavicon("processing", badgeCount, angle);
        if (url) setFaviconHref(url, "image/png");
      };
      drawFrame();
      const timer = window.setInterval(drawFrame, 90);
      return () => window.clearInterval(timer);
    }

    const url = renderCanvasFavicon(faviconState, badgeCount, 0);
    if (url) {
      setFaviconHref(url, "image/png");
    }
  }, [faviconState, badgeCount]);

  // 5. Real-Time Multi-Tab Sync (BroadcastChannel)
  useEffect(() => {
    if (typeof window === "undefined" || typeof BroadcastChannel === "undefined") {
      return;
    }

    const channel = new BroadcastChannel(CHANNEL_NAME);
    const handleMessage = (event: MessageEvent<TabSyncMessage>) => {
      const msg = event.data;
      if (!msg || !msg.type) return;

      if (msg.type === "LOGOUT") {
        queryClient.clear();
        for (const key of [
          "auth_token",
          "auth_refresh_token",
          "auth_user",
          "auth_role",
          "auth_user_id",
        ]) {
          localStorage.removeItem(key);
          sessionStorage.removeItem(key);
        }
        if (!window.location.pathname.includes("/login")) {
          window.location.href = `${import.meta.env.BASE_URL}login`;
        }
        return;
      }

      if (msg.type === "PAYMENT_SUCCEEDED") {
        void queryClient.invalidateQueries({ queryKey: ["ordinePlata"] });
        void queryClient.invalidateQueries({ queryKey: ["facturi"] });
        void queryClient.invalidateQueries({ queryKey: ["comenzi"] });
        void queryClient.invalidateQueries({ queryKey: ["comenzi-header-badge"] });
        void queryClient.invalidateQueries({ queryKey: ["home-comenzi-count"] });
        pushToast({
          variant: "success",
          title: "Plată sincronizată din alt tab",
          description: "Ordinele de plată și facturile au fost actualizate.",
        });
        return;
      }

      if (msg.type === "ORDER_UPDATED") {
        void queryClient.invalidateQueries({ queryKey: ["comenzi"] });
        void queryClient.invalidateQueries({ queryKey: ["comenzi-header-badge"] });
        void queryClient.invalidateQueries({ queryKey: ["home-comenzi-count"] });
        void queryClient.invalidateQueries({ queryKey: ["comandaDetail"] });
      }
    };

    channel.addEventListener("message", handleMessage);
    return () => {
      channel.removeEventListener("message", handleMessage);
      channel.close();
    };
  }, [pushToast]);

  const value = useMemo<TabContextValue>(
    () => ({
      isTabVisible,
      hasUnsavedChanges,
      setHasUnsavedChanges,
      faviconState,
      setFaviconState,
      badgeCount,
      setBadgeCount,
      setPageTitle,
      setOverrideTitle,
      broadcastEvent: broadcastTabSyncEvent,
    }),
    [isTabVisible, hasUnsavedChanges, faviconState, setFaviconState, badgeCount]
  );

  return <TabContext.Provider value={value}>{children}</TabContext.Provider>;
}
