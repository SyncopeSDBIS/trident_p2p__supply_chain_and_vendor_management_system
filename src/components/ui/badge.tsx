import * as React from "react";
import { cn } from "@/lib/utils";

export interface BadgeProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: "default" | "secondary" | "destructive" | "outline" | "success" | "warning" | "info";
}

function Badge({ className, variant = "default", ...props }: BadgeProps) {
  const variantStyles = {
    default:
      "border-[#002B5B]/20 bg-[#002B5B]/10 text-[#002B5B] dark:border-sky-500/20 dark:bg-sky-500/10 dark:text-sky-300",
    secondary:
      "border-slate-200 bg-slate-100 text-slate-700 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-300",
    destructive:
      "border-rose-500/20 bg-rose-500/10 text-rose-700 dark:text-rose-400",
    outline:
      "border-slate-200 bg-transparent text-slate-700 dark:border-zinc-800 dark:text-zinc-300",
    success:
      "border-emerald-500/20 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400",
    warning:
      "border-amber-500/20 bg-amber-500/10 text-amber-700 dark:text-amber-400",
    info:
      "border-blue-500/20 bg-blue-500/10 text-blue-700 dark:text-blue-400",
  };

  return (
    <div
      className={cn(
        "inline-flex items-center rounded-[2px] border px-1.5 py-0.5 text-[11px] font-medium leading-none tabular-nums transition-colors duration-100",
        variantStyles[variant],
        className
      )}
      {...props}
    />
  );
}

export { Badge };
