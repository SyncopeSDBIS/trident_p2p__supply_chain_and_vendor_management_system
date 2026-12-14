import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cn } from "@/lib/utils";

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  asChild?: boolean;
  variant?: "default" | "destructive" | "outline" | "secondary" | "ghost" | "link";
  size?: "default" | "sm" | "lg" | "icon";
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = "default", size = "default", asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : "button";

    const variantStyles = {
      default:
        "bg-[#002B5B] text-white hover:bg-[#001F42] dark:bg-[#002B5B] dark:hover:bg-[#0A3D7A] dark:border dark:border-sky-400/30",
      destructive:
        "bg-rose-700 text-white hover:bg-rose-800 dark:bg-rose-700 dark:hover:bg-rose-600",
      outline:
        "border border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#111113] hover:bg-[#F1F5F9] dark:hover:bg-[#18181B] text-slate-800 dark:text-zinc-200",
      secondary:
        "bg-slate-100 dark:bg-zinc-800 text-slate-900 dark:text-zinc-100 hover:bg-slate-200 dark:hover:bg-zinc-700 border border-slate-200 dark:border-zinc-700",
      ghost:
        "hover:bg-[#F1F5F9] dark:hover:bg-[#18181B] text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-zinc-100",
      link: "text-[#002B5B] dark:text-sky-400 underline-offset-4 hover:underline p-0 h-auto",
    };

    const sizeStyles = {
      default: "h-8 px-2.5 py-1 text-[13px]",
      sm: "h-7 px-2 py-1 text-xs",
      lg: "h-9 px-3.5 text-[13px]",
      icon: "h-7 w-7",
    };

    return (
      <Comp
        className={cn(
          "inline-flex items-center justify-center whitespace-nowrap rounded-[4px] font-medium transition-colors duration-100 ease-out focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#002B5B] dark:focus-visible:ring-sky-400 disabled:pointer-events-none disabled:opacity-50",
          variantStyles[variant],
          sizeStyles[size],
          className
        )}
        ref={ref}
        {...props}
      />
    );
  }
);
Button.displayName = "Button";

export { Button };
