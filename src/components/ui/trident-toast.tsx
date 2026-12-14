import React, { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { X } from "lucide-react";
import { BrandMark } from "@/components/brand/BrandLogo";
import { TridentToastItem, useUiStore } from "@/store/useUiStore";
import { cn } from "@/lib/utils";

const AUTO_DISMISS_MS = 5000;

function ToastCard({ item }: { item: TridentToastItem }) {
  const navigate = useNavigate();
  const dismissToast = useUiStore((s) => s.dismissToast);

  useEffect(() => {
    const timer = window.setTimeout(() => dismissToast(item.id), AUTO_DISMISS_MS);
    return () => window.clearTimeout(timer);
  }, [item.id, dismissToast]);

  const accentMarkClass =
    item.variant === "error"
      ? "text-rose-600 dark:text-rose-400"
      : item.variant === "success"
        ? "text-[#002B5B] dark:text-[#38BDF8]"
        : "text-[#0A4D96] dark:text-[#38BDF8]";

  const borderClass =
    item.variant === "error"
      ? "border-rose-300 dark:border-rose-900/70"
      : "border-slate-200 dark:border-zinc-800";

  return (
    <div
      role="status"
      aria-live="polite"
      className={cn(
        "pointer-events-auto flex items-center justify-between gap-3 rounded-[6px] border bg-white dark:bg-[#060E1F] px-3.5 py-2.5 shadow-lg max-w-md w-full",
        borderClass
      )}
    >
      <div className="flex items-center gap-2.5 min-w-0">
        <BrandMark className={cn("h-5 w-auto shrink-0", accentMarkClass)} />
        <div className="min-w-0">
          <div className="text-xs font-semibold text-[#09111E] dark:text-white truncate">
            {item.title}
          </div>
          {item.description && (
            <div className="text-[11px] text-[#5B677A] dark:text-zinc-400 truncate mt-0.5">
              {item.description}
            </div>
          )}
        </div>
      </div>

      <div className="flex items-center gap-1.5 shrink-0">
        {item.actionLabel && item.actionHref && (
          <button
            type="button"
            onClick={() => {
              dismissToast(item.id);
              navigate(item.actionHref!);
            }}
            className="text-[11px] font-medium px-2.5 py-1 rounded-[4px] bg-[#EFF6FF] text-[#002B5B] hover:bg-[#DBEAFE] dark:bg-[#0A4D96]/30 dark:text-[#38BDF8] dark:hover:bg-[#0A4D96]/50 transition-colors duration-100 cursor-pointer"
          >
            {item.actionLabel}
          </button>
        )}
        <button
          type="button"
          onClick={() => dismissToast(item.id)}
          aria-label="Dismiss notification"
          className="inline-flex items-center justify-center h-6 w-6 rounded-[4px] text-slate-400 hover:text-slate-700 hover:bg-slate-100 dark:text-zinc-500 dark:hover:text-zinc-200 dark:hover:bg-zinc-800 transition-colors duration-100 cursor-pointer"
        >
          <X className="h-3.5 w-3.5" strokeWidth={1.5} />
        </button>
      </div>
    </div>
  );
}

export function TridentToastViewport() {
  const toasts = useUiStore((s) => s.toasts);

  if (toasts.length === 0) {
    return null;
  }

  return (
    <div
      aria-label="Notifications"
      className="pointer-events-none fixed bottom-4 right-4 z-50 flex flex-col items-end gap-2 max-w-[calc(100vw-2rem)]"
    >
      {toasts.map((item) => (
        <ToastCard key={item.id} item={item} />
      ))}
    </div>
  );
}
