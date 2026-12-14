import React, { useCallback, useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Info, Lock, ArrowRight, X } from "lucide-react";
import { cn } from "@/lib/utils";

export type EnterpriseBadgeVariant =
  | "default"
  | "secondary"
  | "destructive"
  | "outline"
  | "success"
  | "warning"
  | "info"
  | "danger"
  | "neutral";

const VARIANT_PILL_STYLES: Record<EnterpriseBadgeVariant, string> = {
  default:
    "border-[#002B5B]/25 bg-[#002B5B]/[0.07] text-[#002B5B] dark:border-sky-400/30 dark:bg-sky-500/15 dark:text-sky-200",
  secondary:
    "border-slate-300/80 bg-slate-100/90 text-slate-700 dark:border-zinc-700 dark:bg-zinc-800/90 dark:text-zinc-200",
  neutral:
    "border-slate-300/80 bg-slate-100/90 text-slate-700 dark:border-zinc-700 dark:bg-zinc-800/90 dark:text-zinc-200",
  outline:
    "border-slate-300 bg-white/80 text-slate-700 dark:border-zinc-700 dark:bg-zinc-900/80 dark:text-zinc-200",
  success:
    "border-emerald-600/25 bg-emerald-50/90 text-emerald-800 dark:border-emerald-500/35 dark:bg-emerald-500/15 dark:text-emerald-300",
  warning:
    "border-amber-600/25 bg-amber-50/90 text-amber-800 dark:border-amber-500/35 dark:bg-amber-500/15 dark:text-amber-300",
  info:
    "border-sky-600/25 bg-sky-50/90 text-[#002B5B] dark:border-sky-500/35 dark:bg-sky-500/15 dark:text-sky-300",
  destructive:
    "border-rose-600/25 bg-rose-50/90 text-rose-800 dark:border-rose-500/35 dark:bg-rose-500/15 dark:text-rose-300",
  danger:
    "border-rose-600/25 bg-rose-50/90 text-rose-800 dark:border-rose-500/35 dark:bg-rose-500/15 dark:text-rose-300",
};

const VARIANT_DOT_STYLES: Record<EnterpriseBadgeVariant, string> = {
  default: "bg-[#002B5B] dark:bg-sky-400",
  secondary: "bg-slate-400 dark:bg-zinc-500",
  neutral: "bg-slate-400 dark:bg-zinc-500",
  outline: "bg-slate-400 dark:bg-zinc-500",
  success: "bg-emerald-500",
  warning: "bg-amber-500",
  info: "bg-sky-500",
  destructive: "bg-rose-500",
  danger: "bg-rose-500",
};

export interface InfoBadgePopoverProps {
  label: string;
  variant?: EnterpriseBadgeVariant;
  title?: string;
  category?: string;
  description?: string;
  actionHint?: string;
  immutable?: boolean;
  allowedTransitions?: string[];
  code?: string;
  mono?: boolean;
  showDot?: boolean;
  hideInfo?: boolean;
  className?: string;
}

interface PopoverCoords {
  top: number;
  left: number;
  placement: "bottom" | "top";
}

const POPOVER_WIDTH = 304;
const VIEWPORT_PADDING = 12;

export function InfoBadgePopover({
  label,
  variant = "secondary",
  title,
  category,
  description,
  actionHint,
  immutable = false,
  allowedTransitions,
  code,
  mono = false,
  showDot = true,
  hideInfo = false,
  className,
}: InfoBadgePopoverProps) {
  const hasInfo = !hideInfo && Boolean(description || actionHint);
  const popoverId = useId();
  const triggerRef = useRef<HTMLSpanElement | null>(null);
  const popoverRef = useRef<HTMLDivElement | null>(null);
  const openTimerRef = useRef<number | null>(null);
  const closeTimerRef = useRef<number | null>(null);

  const [isHovered, setIsHovered] = useState(false);
  const [isPinned, setIsPinned] = useState(false);
  const [coords, setCoords] = useState<PopoverCoords | null>(null);

  const isOpen = hasInfo && (isHovered || isPinned);

  const clearTimers = useCallback(() => {
    if (openTimerRef.current !== null) {
      window.clearTimeout(openTimerRef.current);
      openTimerRef.current = null;
    }
    if (closeTimerRef.current !== null) {
      window.clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
  }, []);

  const updatePosition = useCallback(() => {
    const el = triggerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const estimatedHeight = 165;
    const spaceBelow = window.innerHeight - rect.bottom;
    const placement: "bottom" | "top" =
      spaceBelow >= estimatedHeight || spaceBelow >= rect.top ? "bottom" : "top";

    const rawLeft = rect.left + rect.width / 2 - POPOVER_WIDTH / 2;
    const clampedLeft = Math.max(
      VIEWPORT_PADDING,
      Math.min(rawLeft, window.innerWidth - POPOVER_WIDTH - VIEWPORT_PADDING)
    );

    const top = placement === "bottom" ? rect.bottom + 8 : rect.top - 8;
    setCoords({ top, left: clampedLeft, placement });
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    updatePosition();
    const handleReposition = () => updatePosition();
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setIsPinned(false);
        setIsHovered(false);
      }
    };
    const handleOutsideClick = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        triggerRef.current?.contains(target) ||
        popoverRef.current?.contains(target)
      ) {
        return;
      }
      setIsPinned(false);
      setIsHovered(false);
    };

    window.addEventListener("scroll", handleReposition, true);
    window.addEventListener("resize", handleReposition);
    window.addEventListener("keydown", handleKeyDown);
    document.addEventListener("mousedown", handleOutsideClick);
    return () => {
      window.removeEventListener("scroll", handleReposition, true);
      window.removeEventListener("resize", handleReposition);
      window.removeEventListener("keydown", handleKeyDown);
      document.removeEventListener("mousedown", handleOutsideClick);
    };
  }, [isOpen, updatePosition]);

  useEffect(() => () => clearTimers(), [clearTimers]);

  const handlePointerEnter = () => {
    if (!hasInfo) return;
    clearTimers();
    openTimerRef.current = window.setTimeout(() => {
      updatePosition();
      setIsHovered(true);
    }, 140);
  };

  const handlePointerLeave = () => {
    if (!hasInfo) return;
    clearTimers();
    closeTimerRef.current = window.setTimeout(() => {
      setIsHovered(false);
    }, 150);
  };

  const handleTogglePin = (e: React.MouseEvent) => {
    e.stopPropagation();
    e.preventDefault();
    if (!hasInfo) return;
    clearTimers();
    updatePosition();
    setIsPinned((prev) => !prev);
  };

  return (
    <>
      <span
        ref={triggerRef}
        onMouseEnter={handlePointerEnter}
        onMouseLeave={handlePointerLeave}
        className={cn(
          "inline-flex items-center gap-1.5 rounded-[4px] border px-2 py-[3px] text-[11px] font-medium leading-tight tracking-[-0.01em] whitespace-nowrap transition-colors duration-100 select-none",
          mono && "font-mono text-[10.5px] font-semibold tracking-normal",
          VARIANT_PILL_STYLES[variant],
          hasInfo && "pr-1.5",
          className
        )}
      >
        {showDot && (
          <span
            aria-hidden="true"
            className={cn("h-1.5 w-1.5 rounded-full shrink-0", VARIANT_DOT_STYLES[variant])}
          />
        )}
        <span>{label}</span>
        {hasInfo && (
          <button
            type="button"
            onClick={handleTogglePin}
            onMouseDown={(e) => e.stopPropagation()}
            aria-label={`Explain ${title || label}`}
            aria-expanded={isOpen}
            aria-controls={isOpen ? popoverId : undefined}
            className={cn(
              "inline-flex items-center justify-center rounded-full opacity-65 hover:opacity-100 focus:opacity-100 focus:outline-none transition-opacity cursor-pointer ml-0.5",
              isPinned && "opacity-100"
            )}
          >
            <Info className="h-3 w-3 shrink-0" strokeWidth={2} />
          </button>
        )}
      </span>

      {isOpen &&
        coords &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            ref={popoverRef}
            id={popoverId}
            role="dialog"
            aria-label={title || label}
            onMouseEnter={handlePointerEnter}
            onMouseLeave={handlePointerLeave}
            onClick={(e) => e.stopPropagation()}
            onMouseDown={(e) => e.stopPropagation()}
            style={{
              position: "fixed",
              top: coords.top,
              left: coords.left,
              width: POPOVER_WIDTH,
              transform: coords.placement === "top" ? "translateY(-100%)" : undefined,
              zIndex: 9999,
            }}
            className="rounded-[6px] border border-slate-200 dark:border-zinc-700/90 bg-white dark:bg-[#111113] shadow-lg shadow-slate-900/10 dark:shadow-black/50 text-left overflow-hidden"
          >
            {/* Header */}
            <div className="flex items-start justify-between gap-2 px-3 py-2 border-b border-slate-100 dark:border-zinc-800 bg-slate-50/70 dark:bg-zinc-900/60">
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 flex-wrap">
                  {category && (
                    <span className="text-[9.5px] font-mono font-semibold uppercase tracking-wider text-slate-500 dark:text-zinc-400">
                      {category}
                    </span>
                  )}
                  {immutable && (
                    <span className="inline-flex items-center gap-0.5 px-1 py-px rounded-[2px] text-[9px] font-mono font-semibold uppercase bg-slate-200/80 text-slate-700 dark:bg-zinc-800 dark:text-zinc-300">
                      <Lock className="h-2.5 w-2.5" strokeWidth={2} />
                      Immutable
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-1.5 mt-0.5">
                  <span
                    className={cn(
                      "h-2 w-2 rounded-full shrink-0",
                      VARIANT_DOT_STYLES[variant]
                    )}
                  />
                  <span className="text-xs font-semibold text-slate-900 dark:text-zinc-100 truncate">
                    {title || label}
                  </span>
                  {code && code !== (title || label) && (
                    <span className="text-[10px] font-mono text-slate-400 dark:text-zinc-500">
                      ({code})
                    </span>
                  )}
                </div>
              </div>
              {isPinned && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setIsPinned(false);
                    setIsHovered(false);
                  }}
                  aria-label="Close details"
                  className="p-0.5 rounded-[3px] text-slate-400 hover:text-slate-700 dark:text-zinc-500 dark:hover:text-zinc-200 cursor-pointer shrink-0"
                >
                  <X className="h-3.5 w-3.5" strokeWidth={1.75} />
                </button>
              )}
            </div>

            {/* Body */}
            <div className="px-3 py-2.5 space-y-2">
              {description && (
                <p className="text-[11.5px] leading-relaxed text-slate-600 dark:text-zinc-300">
                  {description}
                </p>
              )}
              {actionHint && (
                <div className="rounded-[4px] border border-slate-200/80 dark:border-zinc-800 bg-slate-50/80 dark:bg-zinc-900/80 px-2.5 py-2 flex items-start gap-1.5">
                  <ArrowRight
                    className="h-3 w-3 mt-0.5 text-[#002B5B] dark:text-[#38BDF8] shrink-0"
                    strokeWidth={2}
                  />
                  <p className="text-[11px] leading-snug text-slate-700 dark:text-zinc-200">
                    {actionHint}
                  </p>
                </div>
              )}
              {allowedTransitions && allowedTransitions.length > 0 && (
                <div className="pt-1 border-t border-slate-100 dark:border-zinc-800/80">
                  <div className="text-[9.5px] font-mono font-semibold uppercase tracking-wider text-slate-400 dark:text-zinc-500 mb-1">
                    Allowed Transitions
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {allowedTransitions.map((nextState) => (
                      <span
                        key={nextState}
                        className="px-1.5 py-0.5 rounded-[3px] text-[10px] font-mono bg-slate-100 dark:bg-zinc-800/90 text-slate-700 dark:text-zinc-300 border border-slate-200/80 dark:border-zinc-700/80"
                      >
                        → {nextState}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>,
          document.body
        )}
    </>
  );
}
