import React from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Copy,
  Lock,
  MoreHorizontal,
  Search,
  Star,
  X,
} from "lucide-react";
import { useBreadcrumbs } from "@/hooks/useBreadcrumbs";
import { useBreadcrumbContext } from "@/context/BreadcrumbContext";
import { useUiStore } from "@/store/useUiStore";
import {
  ResolvedBreadcrumbItem,
} from "@/models/breadcrumb.models";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Skeleton } from "@/components/ui/skeleton";
import { InfoBadgePopover } from "@/components/ui/info-badge-popover";
import { cn } from "@/lib/utils";

interface BreadcrumbsBarProps {
  showCommandTrigger?: boolean;
  className?: string;
}

export function BreadcrumbsBar({
  showCommandTrigger = false,
  className,
}: BreadcrumbsBarProps) {
  const location = useLocation();
  const navigate = useNavigate();
  const breadcrumbs = useBreadcrumbs();
  const { dynamicMeta, pins, isPinned, togglePin, removePin } = useBreadcrumbContext();
  const { setCommandPaletteOpen, pushToast } = useUiStore();

  if (location.pathname === "/login") {
    return null;
  }

  const isHome = location.pathname === "/" || location.pathname === "/home";
  const trail = dynamicMeta.dynamicTrail ?? [];
  const hasTrail = trail.length > 0;
  const visibleTrail = trail.length > 2 ? trail.slice(-2) : trail;
  const shouldCollapse = breadcrumbs.length > 3 || (hasTrail && breadcrumbs.length >= 2);

  const firstItems = shouldCollapse ? [] : breadcrumbs.slice(0, -1);
  const hiddenItems = shouldCollapse ? breadcrumbs.slice(0, -1) : [];
  const lastItem = breadcrumbs[breadcrumbs.length - 1];

  const currentPathWithSearch = `${location.pathname}${location.search}`;
  const pinned = isPinned(currentPathWithSearch);

  const activeLabel =
    (hasTrail ? trail[trail.length - 1].label : lastItem?.name) || "ERP";

  const handleTogglePin = () => {
    togglePin({
      label: activeLabel,
      path: location.pathname,
      search: location.search || undefined,
      badgeLabel: dynamicMeta.statusBadge?.label,
    });
    pushToast({
      variant: "info",
      title: pinned ? "Removed from Quick Access" : "Pinned to Quick Access",
      description: activeLabel,
    });
  };

  const handleCopy = async () => {
    if (!dynamicMeta.copyValue) return;
    try {
      await navigator.clipboard.writeText(dynamicMeta.copyValue);
      pushToast({
        variant: "success",
        title: "Copied to Clipboard",
        description: dynamicMeta.copyValue,
      });
    } catch {
      // clipboard blocked
    }
  };

  return (
    <div
      className={cn(
        "flex items-center justify-between gap-2 min-w-0 w-full",
        className
      )}
    >
      {/* Left: Hierarchical Breadcrumbs + Status Pill + Prev/Next + HATEOAS Trail */}
      <nav
        aria-label="Breadcrumb"
        className="flex items-center text-xs text-slate-500 dark:text-zinc-400 select-none min-w-0 flex-1 overflow-hidden"
      >
        <ol className="flex items-center gap-1 list-none m-0 p-0 overflow-hidden min-w-0 max-w-full whitespace-nowrap">
          <li className="flex items-center shrink-0">
            <Link
              to="/"
              className={cn(
                "px-1.5 py-0.5 rounded-[4px] transition-colors duration-100",
                isHome
                  ? "font-semibold text-[#002B5B] dark:text-zinc-100"
                  : "hover:text-slate-900 dark:hover:text-zinc-100 text-slate-500 dark:text-zinc-400"
              )}
            >
              ERP
            </Link>
          </li>

          {breadcrumbs.length > 0 && (
            <li aria-hidden="true" className="text-slate-300 dark:text-zinc-700 shrink-0">
              <ChevronRight className="h-3 w-3" strokeWidth={1.5} />
            </li>
          )}

          {/* Leading segments */}
          {firstItems.map((item) => (
            <React.Fragment key={item.id}>
              <BreadcrumbSegment
                item={item}
                currentPath={location.pathname}
                showSecurityScope={false}
              />
              <li aria-hidden="true" className="text-slate-300 dark:text-zinc-700 shrink-0">
                <ChevronRight className="h-3 w-3" strokeWidth={1.5} />
              </li>
            </React.Fragment>
          ))}

          {/* Responsive Collapse (...) */}
          {shouldCollapse && hiddenItems.length > 0 && (
            <>
              <li className="flex items-center shrink-0">
                <DropdownMenu>
                  <DropdownMenuTrigger
                    type="button"
                    aria-label="Show intermediate routes"
                    className="inline-flex items-center justify-center h-5 w-5 rounded-[4px] hover:bg-[#F1F5F9] dark:hover:bg-[#18181B] text-slate-500 dark:text-zinc-400 cursor-pointer"
                  >
                    <MoreHorizontal className="h-3.5 w-3.5" strokeWidth={1.5} />
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="start" className="w-56 p-1">
                    {hiddenItems.map((hidden) => (
                      <DropdownMenuItem key={hidden.id} asChild>
                        {hidden.isVirtualNode ? (
                          <span className="text-xs py-1 text-slate-500 dark:text-zinc-400 font-medium cursor-default">
                            {hidden.name}
                          </span>
                        ) : (
                          <Link to={hidden.resolvedHref} className="text-xs py-1 cursor-pointer">
                            {hidden.name}
                          </Link>
                        )}
                      </DropdownMenuItem>
                    ))}
                  </DropdownMenuContent>
                </DropdownMenu>
              </li>
              <li aria-hidden="true" className="text-slate-300 dark:text-zinc-700 shrink-0">
                <ChevronRight className="h-3 w-3" strokeWidth={1.5} />
              </li>
            </>
          )}

          {/* Last matched route segment */}
          {lastItem && (
            <BreadcrumbSegment
              item={{ ...lastItem, isLast: !hasTrail }}
              currentPath={location.pathname}
              showSecurityScope={!hasTrail}
            />
          )}

          {/* Dynamic HATEOAS / Sub-resource Trail (compact, max 2 latest steps) */}
          {visibleTrail.map((step, idx) => {
            const isTrailLast = idx === visibleTrail.length - 1;
            return (
              <React.Fragment key={step.id}>
                <li aria-hidden="true" className="text-slate-300 dark:text-zinc-700 shrink-0">
                  <ChevronRight className="h-3 w-3" strokeWidth={1.5} />
                </li>
                <li className="flex items-center min-w-0">
                  {isTrailLast || !step.onClick ? (
                    <span
                      className="px-1 py-0.5 font-mono font-semibold text-slate-900 dark:text-zinc-100 max-w-[150px] truncate"
                      title={step.label}
                    >
                      {step.label}
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={step.onClick}
                      title={step.label}
                      className="px-1 py-0.5 font-mono rounded-[4px] text-slate-500 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-zinc-100 hover:bg-[#F1F5F9] dark:hover:bg-[#18181B] max-w-[130px] truncate cursor-pointer"
                    >
                      {step.label}
                    </button>
                  )}
                </li>
              </React.Fragment>
            );
          })}

          {/* Contextual Status Pill with interactive (i) explanation */}
          {dynamicMeta.statusBadge && (
            <li className="flex items-center shrink-0 ml-1">
              <InfoBadgePopover
                label={dynamicMeta.statusBadge.label}
                variant={dynamicMeta.statusBadge.variant}
                title={dynamicMeta.statusBadge.title}
                category={dynamicMeta.statusBadge.category}
                description={dynamicMeta.statusBadge.description}
                actionHint={dynamicMeta.statusBadge.actionHint}
                immutable={dynamicMeta.statusBadge.immutable}
                code={dynamicMeta.statusBadge.code}
                mono
              />
            </li>
          )}

          {/* Prev / Next Entity Sibling Switcher */}
          {dynamicMeta.siblings && (dynamicMeta.siblings.prev || dynamicMeta.siblings.next) && (
            <li className="flex items-center gap-0.5 shrink-0 ml-1">
              <button
                type="button"
                disabled={!dynamicMeta.siblings.prev}
                onClick={() => dynamicMeta.siblings?.prev && navigate(dynamicMeta.siblings.prev.to)}
                title={
                  dynamicMeta.siblings.prev
                    ? `Previous: ${dynamicMeta.siblings.prev.label}`
                    : "No previous item"
                }
                aria-label="Previous entity"
                className="inline-flex items-center justify-center h-5 w-5 rounded-[3px] border border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#111113] text-slate-600 dark:text-zinc-300 hover:bg-[#F1F5F9] dark:hover:bg-zinc-800 disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer"
              >
                <ChevronLeft className="h-3 w-3" strokeWidth={1.75} />
              </button>
              <button
                type="button"
                disabled={!dynamicMeta.siblings.next}
                onClick={() => dynamicMeta.siblings?.next && navigate(dynamicMeta.siblings.next.to)}
                title={
                  dynamicMeta.siblings.next
                    ? `Next: ${dynamicMeta.siblings.next.label}`
                    : "No next item"
                }
                aria-label="Next entity"
                className="inline-flex items-center justify-center h-5 w-5 rounded-[3px] border border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#111113] text-slate-600 dark:text-zinc-300 hover:bg-[#F1F5F9] dark:hover:bg-zinc-800 disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer"
              >
                <ChevronRight className="h-3 w-3" strokeWidth={1.75} />
              </button>
            </li>
          )}

          {/* Quick Copy Active Resource ID / URL */}
          {dynamicMeta.copyValue && (
            <li className="flex items-center shrink-0 ml-0.5">
              <button
                type="button"
                onClick={() => void handleCopy()}
                title={`Copy ${dynamicMeta.copyValue}`}
                aria-label={`Copy ${dynamicMeta.copyValue}`}
                className="inline-flex items-center justify-center h-5 w-5 rounded-[3px] text-slate-400 hover:text-slate-800 dark:text-zinc-500 dark:hover:text-zinc-200 hover:bg-[#F1F5F9] dark:hover:bg-zinc-800 cursor-pointer"
              >
                <Copy className="h-3 w-3" strokeWidth={1.5} />
              </button>
            </li>
          )}
        </ol>
      </nav>

      {/* Right: Pin / Favorite + Quick Bookmarks + Optional Command Trigger */}
      <div className="flex items-center gap-1 shrink-0">
        <button
          type="button"
          onClick={handleTogglePin}
          title={pinned ? "Unpin current page" : "Pin page to Quick Access"}
          aria-label={pinned ? "Unpin current page" : "Pin page to Quick Access"}
          className={cn(
            "inline-flex items-center justify-center h-6 w-6 rounded-[4px] transition-colors cursor-pointer",
            pinned
              ? "text-amber-500 hover:bg-amber-500/10"
              : "text-slate-400 hover:text-slate-700 dark:text-zinc-500 dark:hover:text-zinc-200 hover:bg-[#F1F5F9] dark:hover:bg-zinc-800"
          )}
        >
          <Star
            className="h-3.5 w-3.5"
            strokeWidth={1.5}
            fill={pinned ? "currentColor" : "none"}
          />
        </button>

        {pins.length > 0 && (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                type="button"
                title="Pinned Quick Access Bookmarks"
                className="inline-flex items-center gap-1 h-6 px-1.5 text-[10.5px] font-mono font-medium rounded-[4px] border border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#111113] text-slate-600 dark:text-zinc-300 hover:bg-[#F1F5F9] dark:hover:bg-zinc-800 cursor-pointer"
              >
                <span>★ {pins.length}</span>
                <ChevronDown className="h-2.5 w-2.5 opacity-60" strokeWidth={1.5} />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-64 p-1">
              <div className="px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400 dark:text-zinc-500">
                Pinned Quick Access
              </div>
              <DropdownMenuSeparator />
              {pins.map((pin) => (
                <div
                  key={pin.id}
                  className="flex items-center justify-between gap-1 px-1.5 py-1 rounded-[3px] hover:bg-[#F1F5F9] dark:hover:bg-[#18181B]"
                >
                  <button
                    type="button"
                    onClick={() => navigate(`${pin.path}${pin.search || ""}`)}
                    className="flex-1 text-left min-w-0 cursor-pointer"
                  >
                    <div className="text-xs font-medium text-slate-800 dark:text-zinc-200 truncate">
                      {pin.label}
                    </div>
                    <div className="text-[10px] font-mono text-slate-400 dark:text-zinc-500 truncate">
                      {pin.path}
                      {pin.search || ""}
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      removePin(pin.id);
                    }}
                    aria-label={`Remove ${pin.label}`}
                    className="p-1 text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 cursor-pointer"
                  >
                    <X className="h-3 w-3" strokeWidth={1.5} />
                  </button>
                </div>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
        )}

        {showCommandTrigger && (
          <button
            type="button"
            onClick={() => setCommandPaletteOpen(true)}
            className="hidden sm:inline-flex items-center gap-2 h-6 px-2 text-[11px] text-slate-500 dark:text-zinc-400 bg-white dark:bg-[#111113] border border-slate-200 dark:border-zinc-800 rounded-[4px] hover:border-slate-300 dark:hover:border-zinc-700 cursor-pointer"
          >
            <Search className="h-3 w-3 opacity-60" strokeWidth={1.5} />
            <span>Caută pagină sau comandă...</span>
            <kbd className="font-mono text-[9.5px] bg-[#F8FAFC] dark:bg-[#09090B] border border-slate-200 dark:border-zinc-800 rounded-[2px] px-1">
              Ctrl+K
            </kbd>
          </button>
        )}
      </div>
    </div>
  );
}

function BreadcrumbSegment({
  item,
  currentPath,
  showSecurityScope = true,
}: {
  item: ResolvedBreadcrumbItem;
  currentPath: string;
  showSecurityScope?: boolean;
}) {
  const hasSiblings = item.siblings.length > 1;
  const securityTag =
    showSecurityScope && item.securityScope ? (
      <span
        title={`Restricted scope: ${item.securityScope}`}
        className="hidden xl:inline-flex items-center gap-0.5 ml-1 px-1 py-px text-[9px] font-mono font-medium uppercase rounded-[2px] bg-slate-100 text-slate-500 dark:bg-zinc-800/80 dark:text-zinc-400 border border-slate-200/80 dark:border-zinc-700/80 shrink-0"
      >
        <Lock className="h-2.5 w-2.5 opacity-70" strokeWidth={1.75} />
        <span>{item.securityScope}</span>
      </span>
    ) : null;

  if (item.isLoading) {
    return (
      <li className="flex items-center shrink-0">
        <Skeleton className="h-4 w-24 rounded-[3px]" />
      </li>
    );
  }

  if (item.isLast) {
    return (
      <li className="flex items-center min-w-0 shrink-0">
        <span
          aria-current="page"
          className="px-1 py-0.5 font-semibold text-slate-900 dark:text-zinc-100 truncate max-w-[240px]"
          title={item.name}
        >
          {item.name}
        </span>
        {securityTag}
      </li>
    );
  }

  if (hasSiblings) {
    return (
      <li className="flex items-center shrink-0">
        {!item.isVirtualNode ? (
          <Link
            to={item.resolvedHref}
            className="px-1 py-0.5 rounded-[4px] hover:text-slate-900 dark:hover:text-zinc-100 hover:bg-[#F1F5F9] dark:hover:bg-[#18181B] transition-colors truncate max-w-[160px]"
          >
            {item.name}
          </Link>
        ) : null}

        <DropdownMenu>
          <DropdownMenuTrigger
            type="button"
            className={cn(
              "inline-flex items-center gap-0.5 px-1 py-0.5 rounded-[4px] hover:text-slate-900 dark:hover:text-zinc-100 hover:bg-[#F1F5F9] dark:hover:bg-[#18181B] transition-colors cursor-pointer",
              !item.isVirtualNode && "px-0.5"
            )}
            aria-label={`Switch within ${item.name}`}
          >
            {item.isVirtualNode && <span className="truncate max-w-[150px]">{item.name}</span>}
            <ChevronDown className="h-3 w-3 opacity-60 shrink-0" strokeWidth={1.5} />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" className="w-56 p-1">
            <div className="px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400 dark:text-zinc-500">
              {item.name}
            </div>
            <DropdownMenuSeparator />
            {item.siblings.map((sibling) => {
              const isActive = currentPath === sibling.path;
              return (
                <DropdownMenuItem key={sibling.path} asChild>
                  <Link
                    to={sibling.path}
                    className={cn(
                      "flex items-center justify-between text-xs py-1 cursor-pointer",
                      isActive &&
                        "font-semibold bg-[#002B5B]/10 text-[#002B5B] dark:bg-[#0A4D96]/30 dark:text-[#38BDF8]"
                    )}
                  >
                    <span>{sibling.name}</span>
                    {sibling.securityScope && (
                      <span className="inline-flex items-center gap-0.5 text-[9px] font-mono opacity-70">
                        <Lock className="h-2.5 w-2.5" strokeWidth={1.75} />
                        {sibling.securityScope}
                      </span>
                    )}
                  </Link>
                </DropdownMenuItem>
              );
            })}
          </DropdownMenuContent>
        </DropdownMenu>

        {securityTag}
      </li>
    );
  }

  return (
    <li className="flex items-center shrink-0">
      {item.isVirtualNode ? (
        <span className="px-1 py-0.5 font-medium text-slate-600 dark:text-zinc-300">
          {item.name}
        </span>
      ) : (
        <Link
          to={item.resolvedHref}
          className="px-1 py-0.5 rounded-[4px] hover:text-slate-900 dark:hover:text-zinc-100 hover:bg-[#F1F5F9] dark:hover:bg-[#18181B] transition-colors truncate max-w-[160px]"
        >
          {item.name}
        </Link>
      )}
      {securityTag}
    </li>
  );
}
