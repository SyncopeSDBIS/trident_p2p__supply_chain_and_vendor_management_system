import React from "react";
import { ChevronDown, RefreshCw } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useCurrency } from "@/context/CurrencyContext";
import { ReportingCurrency } from "@/services/fxService";
import { authService } from "@/services/authService";
import { hasRole } from "@/lib/rbac";
import { useUiStore } from "@/store/useUiStore";

export function CurrencySelectorButton() {
  const {
    reportingCurrency,
    setReportingCurrency,
    fxSnapshot,
    isLoadingFx,
    isRefreshingFx,
    refreshFx,
    selectableReportingCurrencies,
  } = useCurrency();
  const pushToast = useUiStore((s) => s.pushToast);

  const currentRole = authService.getCurrentRole();
  const canRefresh = hasRole(currentRole, ["ROLE_ADMIN", "ROLE_FINANCE"]);
  const isLive = fxSnapshot?.live === true;
  const isStale = fxSnapshot?.stale === true;

  const keyRates = Object.entries(fxSnapshot?.ratesToBase ?? {})
    .filter(
      ([code]) => code !== reportingCurrency && ["RON", "EUR", "USD", "GBP", "CHF"].includes(code)
    )
    .slice(0, 4);

  const handleRefresh = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const res = await refreshFx();
    if (res) {
      pushToast({
        variant: res.live ? "success" : "info",
        title: res.live ? "FX Rates Updated" : "Offline FX Fallback Active",
        description: `${res.source} (${res.asOfDate})`,
      });
    } else {
      pushToast({
        variant: "error",
        title: "FX Refresh Failed",
        description: "Could not refresh reference exchange rates from backend.",
      });
    }
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          title={
            fxSnapshot
              ? `Reporting currency · ${fxSnapshot.source} (${fxSnapshot.asOfDate})`
              : "Reporting currency (loading FX rates)"
          }
          className="hidden sm:inline-flex items-center gap-1.5 h-7 px-2 text-[11px] font-mono font-medium rounded-[4px] border border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#111113] text-slate-700 dark:text-zinc-200 hover:bg-[#F1F5F9] dark:hover:bg-[#18181B] transition-colors duration-100 cursor-pointer"
        >
          <span
            className={`h-1.5 w-1.5 rounded-full ${
              isLoadingFx
                ? "bg-slate-400 animate-pulse"
                : isLive
                  ? "bg-emerald-500"
                  : isStale
                    ? "bg-amber-500"
                    : "bg-slate-400"
            }`}
          />
          <span>{reportingCurrency}</span>
          <ChevronDown className="h-3 w-3 opacity-50" strokeWidth={1.5} />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-64 p-1.5">
        <div className="flex items-center justify-between px-2 py-1">
          <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 dark:text-zinc-500">
            Reporting Currency
          </span>
          {fxSnapshot && (
            <span
              className={`text-[10px] font-mono font-semibold px-1.5 py-0.5 rounded-[3px] ${
                isLive
                  ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300"
                  : "bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300"
              }`}
            >
              {isLive ? "LIVE" : "CACHED"}
            </span>
          )}
        </div>

        {selectableReportingCurrencies.map((cur: ReportingCurrency) => (
          <DropdownMenuItem
            key={cur}
            onClick={() => setReportingCurrency(cur)}
            className={`text-xs py-1.5 cursor-pointer font-mono ${
              reportingCurrency === cur
                ? "font-semibold bg-[#002B5B]/10 text-[#002B5B] dark:bg-[#002B5B]/40 dark:text-sky-300"
                : "text-slate-700 dark:text-zinc-300"
            }`}
          >
            <div className="flex items-center justify-between w-full">
              <span>{cur}</span>
              {reportingCurrency === cur && (
                <span className="h-1.5 w-1.5 rounded-full bg-[#002B5B] dark:bg-sky-400" />
              )}
            </div>
          </DropdownMenuItem>
        ))}

        {fxSnapshot && (
          <>
            <DropdownMenuSeparator />
            <div className="px-2 py-1.5 space-y-1">
              <div className="text-[10px] font-medium text-slate-500 dark:text-zinc-400 flex items-center justify-between">
                <span className="truncate">{fxSnapshot.source}</span>
                <span className="font-mono shrink-0 ml-2">{fxSnapshot.asOfDate}</span>
              </div>
              {keyRates.length > 0 && (
                <div className="grid grid-cols-2 gap-1 pt-0.5">
                  {keyRates.map(([code, rate]) => (
                    <div
                      key={code}
                      className="text-[10.5px] font-mono text-slate-600 dark:text-zinc-300 bg-slate-50 dark:bg-zinc-900/70 px-1.5 py-0.5 rounded-[3px] tabular-nums"
                    >
                      1 {code} = {Number(rate).toFixed(4)}
                    </div>
                  ))}
                </div>
              )}
              {canRefresh && (
                <button
                  type="button"
                  onClick={handleRefresh}
                  disabled={isRefreshingFx}
                  className="mt-1 w-full inline-flex items-center justify-center gap-1.5 h-6 px-2 text-[10.5px] font-medium rounded-[3px] border border-slate-200 dark:border-zinc-700 bg-white dark:bg-[#18181B] text-slate-700 dark:text-zinc-200 hover:bg-slate-50 dark:hover:bg-zinc-800 disabled:opacity-50 cursor-pointer"
                >
                  <RefreshCw className={`h-3 w-3 ${isRefreshingFx ? "animate-spin" : ""}`} />
                  <span>{isRefreshingFx ? "Syncing BNR / ECB..." : "Refresh Live FX"}</span>
                </button>
              )}
            </div>
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
