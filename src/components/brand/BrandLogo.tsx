import React, { useState } from "react";
import { Link } from "react-router-dom";
import { cn } from "@/lib/utils";

export type BrandLogoVariant = "navbar" | "showcase" | "kinetic-inline" | "loader" | "payment";

export interface BrandMarkProps {
  className?: string;
  animated?: "none" | "hover";
}

export function BrandMark({ className, animated = "none" }: BrandMarkProps) {
  const isHover = animated === "hover";

  return (
    <svg
      viewBox="0 0 220 260"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={cn("overflow-visible", isHover && "trident-mark-hover", className)}
      aria-hidden="true"
    >
      <path
        d="M110 10 L138 76.7 L120 66 V248 H100 V66 L82 76.7 L110 10 Z"
        fill="currentColor"
        className={cn(isHover && "trident-path-spear")}
      />
      <path
        d="M88 214 L34 182 V60 L54 80 V171 L88 191 V214 Z"
        fill="currentColor"
        className={cn(isHover && "trident-path-left")}
      />
      <path
        d="M132 214 L186 182 V60 L166 80 V171 L132 191 V214 Z"
        fill="currentColor"
        className={cn(isHover && "trident-path-right")}
      />
    </svg>
  );
}

/**
 * Exact Kinetic Parcel Motion SVG from the Trident Brand Identity System (Slide 02):
 * Isometric parcel wireframe + orange tape + ripple circle + breathing arms + piercing center arrow.
 */
function TridentKineticParcelSvg({
  className,
  inverted = false,
}: {
  className?: string;
  inverted?: boolean;
}) {
  return (
    <svg
      viewBox="0 0 220 260"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={cn(
        "overflow-hidden select-none",
        inverted ? "text-white" : "text-[#002B5B] dark:text-[#F8FAFC]",
        className
      )}
      aria-hidden="true"
    >
      <circle
        className="trident-kinetic-ripple"
        cx="110"
        cy="92"
        r="46"
        stroke="currentColor"
        strokeWidth="1.4"
        fill="none"
      />
      <g className="trident-kinetic-parcel">
        <path
          d="M110 66.5 L158 95 L110 123.5 L62 95 Z"
          fill="currentColor"
          fillOpacity="0.04"
          stroke="currentColor"
          strokeOpacity="0.45"
          strokeWidth="1.15"
          strokeDasharray="3 3"
          strokeLinejoin="round"
        />
        <path
          d="M86 80.75 L134 109.25 V123"
          stroke="rgba(255, 90, 31, 0.85)"
          strokeWidth="1.4"
          strokeDasharray="3.5 2.5"
          strokeLinecap="round"
          fill="none"
        />
        <path
          d="M62 95 V171 L110 199.5 L158 171 V95"
          fill="none"
          stroke="currentColor"
          strokeOpacity="0.32"
          strokeWidth="1.1"
          strokeDasharray="3 3"
          strokeLinejoin="round"
        />
        <line
          x1="110"
          y1="123.5"
          x2="110"
          y2="199.5"
          stroke="currentColor"
          strokeOpacity="0.4"
          strokeWidth="1.15"
          strokeDasharray="3 3"
        />
        <path
          d="M110 66.5 V142.5 L62 171 M110 142.5 L158 171"
          stroke="currentColor"
          strokeOpacity="0.18"
          strokeWidth="0.9"
          strokeDasharray="1.5 3.5"
          fill="none"
        />
      </g>
      <path
        className="trident-kinetic-arm-left"
        d="M88 214 L34 182 V60 L54 80 V171 L88 191 V214 Z"
        fill="currentColor"
      />
      <path
        className="trident-kinetic-arm-right"
        d="M132 214 L186 182 V60 L166 80 V171 L132 191 V214 Z"
        fill="currentColor"
      />
      <path
        className="trident-kinetic-arrow"
        d="M110 10 L138 76.7 L120 66 V248 H100 V66 L82 76.7 L110 10 Z"
        fill="currentColor"
      />
    </svg>
  );
}

export interface BrandLogoProps {
  className?: string;
  variant?: BrandLogoVariant;
  size?: "sm" | "md" | "lg";
  showWordmark?: boolean;
  subtitle?: string;
  statusLabel?: string;
  inverted?: boolean;
  to?: string;
  onClick?: () => void;
}

const MARK_SIZE_CLASSES: Record<"sm" | "md" | "lg", string> = {
  sm: "h-6 w-auto",
  md: "h-7 w-auto",
  lg: "h-10 w-auto",
};

const WORDMARK_SIZE_CLASSES: Record<"sm" | "md" | "lg", string> = {
  sm: "text-[13px] tracking-[0.08em]",
  md: "text-[14px] tracking-[0.08em]",
  lg: "text-[18px] tracking-[0.06em]",
};

export function BrandLogo({
  className,
  variant = "navbar",
  size = "sm",
  showWordmark = true,
  subtitle = "SUPPLY CHAIN ERP",
  statusLabel,
  inverted = false,
  to,
  onClick,
}: BrandLogoProps) {
  const [replayKey, setReplayKey] = useState(0);

  // Static full kinetic showcase (e.g., Login panel) — click to replay
  if (variant === "showcase") {
    return (
      <div
        key={replayKey}
        onClick={() => setReplayKey((k) => k + 1)}
        title="Click to replay animation"
        className={cn(
          "relative flex flex-col items-center justify-center gap-4 select-none cursor-pointer",
          inverted ? "text-white" : "text-[#002B5B] dark:text-[#F8FAFC]",
          className
        )}
      >
        <TridentKineticParcelSvg inverted={inverted} className="w-40 h-48" />
        {showWordmark && (
          <div className="trident-kinetic-text flex flex-col items-center leading-none text-center">
            <span
              className={cn(
                "text-[28px] font-extrabold uppercase tracking-[0.1em]",
                inverted ? "text-white" : "text-[#002B5B] dark:text-[#F8FAFC]"
              )}
            >
              TRIDENT
            </span>
            {subtitle && (
              <span
                className={cn(
                  "mt-2 text-[10px] font-medium uppercase tracking-[0.16em]",
                  inverted ? "text-sky-200/80" : "text-[#002B5B]/75 dark:text-zinc-400"
                )}
              >
                {subtitle}
              </span>
            )}
          </div>
        )}
      </div>
    );
  }

  // Inline horizontal kinetic badge (e.g., Home Executive Header Strip)
  if (variant === "kinetic-inline") {
    return (
      <div
        key={replayKey}
        onClick={() => setReplayKey((k) => k + 1)}
        title="Click to replay animation"
        className={cn(
          "inline-flex items-center gap-2.5 shrink-0 select-none cursor-pointer text-[#002B5B] dark:text-[#F8FAFC]",
          className
        )}
      >
        <TridentKineticParcelSvg className="h-11 w-10 shrink-0" />
        {showWordmark && (
          <div className="flex flex-col leading-none">
            <span className="text-[18px] font-bold uppercase tracking-[0.06em] text-[#002B5B] dark:text-[#F8FAFC]">
              TRIDENT
            </span>
            {subtitle && (
              <span className="mt-0.5 text-[9px] font-semibold uppercase tracking-wider text-slate-500 dark:text-zinc-400">
                {subtitle}
              </span>
            )}
          </div>
        )}
      </div>
    );
  }

  // Loader / Payment processing state
  if (variant === "loader" || variant === "payment") {
    const isPayment = variant === "payment";
    return (
      <div
        role="status"
        aria-live="polite"
        className={cn(
          "flex flex-col items-center justify-center gap-2 select-none text-[#002B5B] dark:text-[#F8FAFC]",
          className
        )}
      >
        <TridentKineticParcelSvg className={isPayment ? "w-20 h-24" : "w-28 h-32"} />

        {showWordmark && (
          <div className="trident-kinetic-text flex flex-col items-center leading-none text-center">
            <span className="text-[18px] font-extrabold uppercase tracking-[0.08em] text-[#002B5B] dark:text-[#F8FAFC]">
              TRIDENT
            </span>
            {subtitle && (
              <span className="mt-1.5 text-[9.5px] font-medium uppercase tracking-[0.14em] text-[#002B5B]/75 dark:text-zinc-400">
                {subtitle}
              </span>
            )}
          </div>
        )}

        {statusLabel && (
          <span className="mt-1 text-xs font-medium text-slate-600 dark:text-zinc-300">
            {statusLabel}
          </span>
        )}
      </div>
    );
  }

  // Compact Navbar / Sidebar hover micro-interaction
  const content = (
    <div
      className={cn(
        "group inline-flex items-center gap-2 shrink-0 select-none text-[#002B5B] dark:text-[#F8FAFC]",
        className
      )}
    >
      <BrandMark
        animated="hover"
        className={cn("shrink-0", MARK_SIZE_CLASSES[size])}
      />
      {showWordmark && (
        <div className="flex flex-col leading-none">
          <span
            className={cn(
              "trident-wordmark-shimmer font-bold uppercase tracking-tight text-[#002B5B] dark:text-[#F8FAFC]",
              WORDMARK_SIZE_CLASSES[size]
            )}
          >
            TRIDENT
          </span>
          {subtitle && (
            <span className="mt-0.5 text-[9px] font-semibold uppercase tracking-wider text-slate-500 dark:text-zinc-400">
              {subtitle}
            </span>
          )}
        </div>
      )}
    </div>
  );

  if (to) {
    return (
      <Link
        to={to}
        onClick={onClick}
        className="group inline-flex items-center no-underline focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#002B5B] rounded-[4px]"
        aria-label="TRIDENT Supply Chain ERP"
      >
        {content}
      </Link>
    );
  }

  return content;
}
