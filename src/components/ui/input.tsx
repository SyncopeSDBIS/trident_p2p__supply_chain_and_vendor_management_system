import * as React from "react";
import { cn } from "@/lib/utils";

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  error?: string;
}

const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, type, error, onWheel, ...props }, ref) => {
    return (
      <div className="w-full">
        <input
          type={type}
          onWheel={(e) => {
            if (type === "number") {
              e.currentTarget.blur();
            }
            onWheel?.(e);
          }}
          className={cn(
            "flex h-8 w-full rounded-[4px] border border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#111113] px-2.5 py-1 text-[13px] text-slate-900 dark:text-zinc-100 tabular-nums transition-colors duration-100 file:border-0 file:bg-transparent file:text-xs file:font-medium placeholder:text-slate-400 dark:placeholder:text-zinc-500 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#002B5B] dark:focus-visible:ring-sky-400 disabled:cursor-not-allowed disabled:opacity-50",
            error && "border-rose-600 focus-visible:ring-rose-600",
            className
          )}
          ref={ref}
          {...props}
        />
        {error && <p className="text-[11px] text-rose-600 dark:text-rose-400 mt-1">{error}</p>}
      </div>
    );
  }
);
Input.displayName = "Input";

export { Input };
