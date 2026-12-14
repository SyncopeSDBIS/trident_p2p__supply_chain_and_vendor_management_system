import React from "react";
import { cn } from "@/lib/utils";

export interface KpiItem {
  label: string;
  value: string | number;
  delta?: string;
  isPositive?: boolean;
  subtext?: string;
}

export function KpiStrip({ items, className }: { items: KpiItem[]; className?: string }) {
  return (
    <div
      className={cn(
        "grid grid-cols-2 lg:grid-cols-4 border border-slate-200 dark:border-zinc-800 rounded-[4px] bg-white dark:bg-[#111113] divide-x divide-y lg:divide-y-0 divide-slate-200 dark:divide-zinc-800",
        className
      )}
    >
      {items.map((kpi, index) => (
        <div key={index} className="px-3 py-2 min-w-0">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-zinc-400 truncate">
              {kpi.label}
            </span>
            {kpi.delta && (
              <span
                className={cn(
                  "text-[11px] font-medium tabular-nums shrink-0",
                  kpi.isPositive
                    ? "text-emerald-700 dark:text-emerald-400"
                    : "text-amber-700 dark:text-amber-400"
                )}
              >
                {kpi.delta}
              </span>
            )}
          </div>
          <div className="flex items-baseline justify-between gap-2 mt-1">
            <span className="text-base font-semibold tracking-tight text-slate-900 dark:text-zinc-100 tabular-nums">
              {kpi.value}
            </span>
            {kpi.subtext && (
              <span className="text-[11px] text-slate-400 dark:text-zinc-500 truncate">
                {kpi.subtext}
              </span>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}
