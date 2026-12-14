import React, { useEffect, useRef } from "react";
import { useQuery } from "@tanstack/react-query";
import axios from "axios";
import { useTabManager } from "@/hooks/useTabManager";
import { cn } from "@/lib/utils";

interface ActuatorHealthResponse {
  status?: "UP" | "DOWN" | "OUT_OF_SERVICE" | "UNKNOWN" | string;
}

async function fetchBackendHealth(): Promise<"UP" | "DOWN"> {
  try {
    const res = await axios.get<ActuatorHealthResponse>("/actuator/health", {
      timeout: 5000,
    });
    return res.data?.status === "UP" ? "UP" : "DOWN";
  } catch {
    return "DOWN";
  }
}

export function SystemHealthBadge() {
  const { isTabVisible } = useTabManager();
  const wasHiddenRef = useRef(false);

  const { data: status, isFetching, refetch } = useQuery({
    queryKey: ["system-actuator-health"],
    queryFn: fetchBackendHealth,
    refetchInterval: isTabVisible ? 30000 : false,
    refetchOnWindowFocus: false,
    retry: false,
  });

  useEffect(() => {
    if (!isTabVisible) {
      wasHiddenRef.current = true;
    } else if (wasHiddenRef.current) {
      wasHiddenRef.current = false;
      void refetch();
    }
  }, [isTabVisible, refetch]);

  const isUp = status === "UP";
  const isChecking = status === undefined;

  const dotClass = isChecking
    ? "bg-slate-400 dark:bg-zinc-500 animate-pulse"
    : isUp
      ? "bg-emerald-500"
      : "bg-rose-500";

  const label = isChecking ? "API…" : isUp ? "API Online" : "API Offline";

  return (
    <button
      type="button"
      onClick={() => void refetch()}
      disabled={isFetching}
      title={
        isUp
          ? "Backend API operational (Actuator UP). Click to re-check."
          : "Backend API unreachable or DOWN. Click to retry."
      }
      aria-label={`Backend API status: ${label}`}
      className={cn(
        "hidden md:inline-flex items-center gap-1.5 h-7 px-2 text-[11px] font-medium rounded-[4px] border transition-colors duration-100 cursor-pointer",
        isUp || isChecking
          ? "border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#111113] text-slate-600 dark:text-zinc-300 hover:bg-[#F1F5F9] dark:hover:bg-[#18181B]"
          : "border-rose-200 dark:border-rose-900/70 bg-rose-50/70 dark:bg-rose-950/40 text-rose-700 dark:text-rose-400 hover:bg-rose-100/80"
      )}
    >
      <span
        aria-hidden="true"
        className={cn("h-1.5 w-1.5 rounded-full shrink-0", dotClass)}
      />
      <span className="tracking-tight">{label}</span>
    </button>
  );
}
