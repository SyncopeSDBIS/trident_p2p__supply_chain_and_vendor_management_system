import React from "react";
import { useNavigate } from "react-router-dom";
import { authService } from "@/services/authService";
import { hasRole } from "@/lib/rbac";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export type EmptyStateVariant =
  | "empty-list"
  | "empty-search"
  | "empty-documents"
  | "empty-workflow"
  | "error";

export interface EmptyStateAction {
  label: string;
  onClick?: () => void;
  href?: string;
  icon?: React.ReactNode;
  variant?: "primary" | "secondary";
  allowedRoles?: string[];
}

export interface TridentEmptyStateProps {
  tag?: string;
  title: string;
  description?: string;
  variant?: EmptyStateVariant;
  primaryAction?: EmptyStateAction;
  secondaryAction?: EmptyStateAction;
  compact?: boolean;
  className?: string;
}

export function TridentEmptyState({
  title,
  description,
  primaryAction,
  secondaryAction,
  className = "",
}: TridentEmptyStateProps) {
  const navigate = useNavigate();
  const currentRole = authService.getCurrentRole();

  const showPrimary = primaryAction && hasRole(currentRole, primaryAction.allowedRoles);
  const showSecondary = secondaryAction && hasRole(currentRole, secondaryAction.allowedRoles);

  const handleAction = (action: EmptyStateAction) => {
    if (action.onClick) {
      action.onClick();
    } else if (action.href) {
      navigate(action.href);
    }
  };

  return (
    <div
      className={cn(
        "w-full flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 border border-slate-200 dark:border-zinc-800 rounded-[4px] bg-white dark:bg-[#111113] px-3 py-2.5 text-left",
        className
      )}
    >
      <div className="min-w-0">
        <span className="text-[13px] font-medium text-slate-800 dark:text-zinc-200">{title}</span>
        {description && (
          <span className="text-xs text-slate-500 dark:text-zinc-400 sm:ml-2 block sm:inline">
            {description}
          </span>
        )}
      </div>

      {(showPrimary || showSecondary) && (
        <div className="flex items-center gap-2 shrink-0">
          {showSecondary && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => handleAction(secondaryAction!)}
              className="gap-1.5"
            >
              {secondaryAction!.icon}
              <span>{secondaryAction!.label}</span>
            </Button>
          )}
          {showPrimary && (
            <Button
              type="button"
              size="sm"
              onClick={() => handleAction(primaryAction!)}
              className="gap-1.5"
            >
              {primaryAction!.icon}
              <span>{primaryAction!.label}</span>
            </Button>
          )}
        </div>
      )}
    </div>
  );
}
