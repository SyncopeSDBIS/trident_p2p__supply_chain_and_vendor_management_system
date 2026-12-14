import * as React from "react";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";

export interface SlideOverDrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: string;
  children: React.ReactNode;
  width?: string;
}

export function SlideOverDrawer({
  open,
  onOpenChange,
  title,
  description,
  children,
  width = "max-w-[520px]",
}: SlideOverDrawerProps) {
  return (
    <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-slate-950/35 dark:bg-black/60 transition-opacity duration-100" />
        <DialogPrimitive.Content
          className={cn(
            "fixed inset-y-0 right-0 z-50 flex h-full w-full flex-col border-l border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#111113] text-slate-900 dark:text-zinc-100 shadow-lg duration-100",
            width
          )}
        >
          <div className="flex items-center justify-between border-b border-slate-200 dark:border-zinc-800 px-4 py-3 bg-[#F8FAFC] dark:bg-[#18181B]">
            <div className="min-w-0 pr-4">
              <DialogPrimitive.Title className="text-sm font-semibold tracking-tight text-slate-900 dark:text-zinc-100 truncate">
                {title}
              </DialogPrimitive.Title>
              {description && (
                <DialogPrimitive.Description className="text-[11px] font-mono text-slate-500 dark:text-zinc-400 mt-0.5 truncate">
                  {description}
                </DialogPrimitive.Description>
              )}
            </div>
            <DialogPrimitive.Close className="rounded-[4px] p-1 text-slate-500 hover:text-slate-900 dark:text-zinc-400 dark:hover:text-zinc-100 hover:bg-slate-200/60 dark:hover:bg-zinc-800 focus:outline-none focus:ring-1 focus:ring-[#002B5B] dark:focus:ring-sky-400">
              <X className="h-4 w-4" strokeWidth={1.5} />
              <span className="sr-only">Close</span>
            </DialogPrimitive.Close>
          </div>
          <div className="flex-1 overflow-y-auto p-4">{children}</div>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}
