import * as React from "react";
import { AlertCircle, CheckCircle2, Info, XCircle } from "lucide-react";
import { cn } from "@/lib/utils";

export interface AlertProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: "default" | "destructive" | "success" | "warning";
  title?: string;
  onRetry?: () => void;
}

const Alert = React.forwardRef<HTMLDivElement, AlertProps>(
  ({ className, variant = "default", title, children, onRetry, ...props }, ref) => {
    const variantStyles = {
      default:
        "border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#111113] text-slate-900 dark:text-zinc-100",
      destructive:
        "border-rose-500/30 bg-rose-500/10 text-rose-800 dark:text-rose-300 [&>svg]:text-rose-600 dark:[&>svg]:text-rose-400",
      success:
        "border-emerald-500/30 bg-emerald-500/10 text-emerald-800 dark:text-emerald-300 [&>svg]:text-emerald-600 dark:[&>svg]:text-emerald-400",
      warning:
        "border-amber-500/30 bg-amber-500/10 text-amber-800 dark:text-amber-300 [&>svg]:text-amber-600 dark:[&>svg]:text-amber-400",
    };

    const icons = {
      default: <Info className="h-4 w-4" strokeWidth={1.5} />,
      destructive: <XCircle className="h-4 w-4" strokeWidth={1.5} />,
      success: <CheckCircle2 className="h-4 w-4" strokeWidth={1.5} />,
      warning: <AlertCircle className="h-4 w-4" strokeWidth={1.5} />,
    };

    return (
      <div
        ref={ref}
        role="alert"
        className={cn(
          "relative w-full rounded-[4px] border p-2.5 text-[13px] [&>svg~*]:pl-6 [&>svg]:absolute [&>svg]:left-2.5 [&>svg]:top-3",
          variantStyles[variant],
          className
        )}
        {...props}
      >
        {icons[variant]}
        <div>
          {title && (
            <h5 className="mb-0.5 text-xs font-semibold leading-none tracking-tight">{title}</h5>
          )}
          <div className="text-xs opacity-90">{children}</div>
          {onRetry && (
            <button
              onClick={onRetry}
              className="mt-1.5 text-xs font-semibold underline underline-offset-2 hover:opacity-80"
            >
              Retry operation
            </button>
          )}
        </div>
      </div>
    );
  }
);
Alert.displayName = "Alert";

export { Alert };
