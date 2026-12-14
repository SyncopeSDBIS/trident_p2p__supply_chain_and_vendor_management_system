import React, { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useNavigate, useSearchParams } from "react-router-dom";
import {
  ActivityEventItem,
  DashboardRange,
  dashboardService,
  TimeSeriesPoint,
} from "@/services/dashboardService";
import { DEFAULT_CURRENCIES, ReportingCurrency } from "@/services/fxService";
import { useCurrency } from "@/context/CurrencyContext";
import { authService } from "@/services/authService";
import { canPerformAction, isAdminRole } from "@/lib/rbac";
import { useTabManager } from "@/hooks/useTabManager";
import { useBreadcrumbContext, useSetBreadcrumbMeta } from "@/context/BreadcrumbContext";
import { StatusBadge } from "@/components/domain/StatusBadge";
import { Button } from "@/components/ui/button";
import { Alert } from "@/components/ui/alert";
import { Skeleton } from "@/components/ui/skeleton";
import { SlideOverDrawer } from "@/components/ui/slide-over-drawer";
import { ErrorBoundary } from "@/components/ui/error-boundary";
import { TridentEmptyState } from "@/components/ui/TridentEmptyState";
import { formatCurrency, formatDisplayId, formatTextWithShortIds } from "@/lib/utils";
import {
  Activity,
  AlertTriangle,
  ArrowUpRight,
  ChevronRight,
  Copy,
  CreditCard,
  Database,
  ExternalLink,
  Plus,
  RefreshCw,
  Server,
  Star,
  TrendingDown,
  TrendingUp,
} from "lucide-react";
import { cn } from "@/lib/utils";

const RANGE_OPTIONS: Array<{ value: DashboardRange; label: string }> = [
  { value: "7d", label: "7 Days" },
  { value: "30d", label: "30 Days" },
  { value: "12m", label: "12 Months" },
];

const CURRENCY_OPTIONS: ReportingCurrency[] = DEFAULT_CURRENCIES;

function parseRange(raw: string | null): DashboardRange {
  if (raw === "7d" || raw === "30d" || raw === "12m") return raw;
  return "30d";
}

function parseCurrency(raw: string | null, fallback: ReportingCurrency = "RON"): ReportingCurrency {
  const upper = (raw || "").toUpperCase();
  if (DEFAULT_CURRENCIES.includes(upper as ReportingCurrency)) {
    return upper as ReportingCurrency;
  }
  return fallback;
}

function formatDelta(pct: number): { text: string; positive: boolean; neutral: boolean } {
  if (!pct || pct === 0) return { text: "0.0%", positive: true, neutral: true };
  const sign = pct > 0 ? "+" : "";
  return { text: `${sign}${pct.toFixed(1)}%`, positive: pct > 0, neutral: false };
}

function formatCompactAxisValue(value: number): string {
  if (value <= 0) return "0";
  if (value >= 1_000_000) return `${(value / 1_000_000).toFixed(1)}M`;
  if (value >= 1_000) return `${(value / 1_000).toFixed(1)}k`;
  return String(Math.round(value));
}

function formatRelativeTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleString("ro-RO", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function TimeSeriesChart({
  points,
  currency,
  onSelect12m,
  currentRange,
}: {
  points: TimeSeriesPoint[];
  currency: string;
  onSelect12m: () => void;
  currentRange: DashboardRange;
}) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const { maxVal, hasAnyData } = useMemo(() => {
    let max = 0;
    for (const p of points) {
      max = Math.max(max, Number(p.ordersVolume) || 0, Number(p.settledVolume) || 0);
    }
    return { maxVal: max, hasAnyData: max > 0 };
  }, [points]);

  if (!hasAnyData) {
    return (
      <div className="py-8">
        <TridentEmptyState
          title="No order or payment volume recorded in this window."
          description="Try switching to 12 Months or create a new purchase order to populate live metrics."
          primaryAction={
            currentRange !== "12m"
              ? { label: "Switch to 12 Months", onClick: onSelect12m }
              : undefined
          }
        />
      </div>
    );
  }

  const width = 660;
  const height = 210;
  const padL = 56;
  const padR = 14;
  const padT = 16;
  const padB = 28;
  const innerW = width - padL - padR;
  const innerH = height - padT - padB;
  const slotW = innerW / Math.max(1, points.length);
  const pairGap = 2;
  const singleBarW = Math.max(3, Math.min(16, (slotW * 0.68 - pairGap) / 2));

  const labelStep = points.length <= 12 ? 1 : Math.ceil(points.length / 7);
  const hovered = hoveredIdx !== null ? points[hoveredIdx] : null;
  const hoveredPctX =
    hoveredIdx !== null ? ((padL + hoveredIdx * slotW + slotW / 2) / width) * 100 : 50;

  return (
    <div className="space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
        <div className="flex items-center gap-4">
          <span className="inline-flex items-center gap-1.5 text-slate-600 dark:text-zinc-300">
            <span className="h-2.5 w-2.5 rounded-[2px] bg-[#002B5B] dark:bg-[#0A4D96]" />
            <span>Orders Volume</span>
          </span>
          <span className="inline-flex items-center gap-1.5 text-slate-600 dark:text-zinc-300">
            <span className="h-2.5 w-2.5 rounded-[2px] bg-[#38BDF8]" />
            <span>Settled (Paid)</span>
          </span>
        </div>

        <span className="font-mono text-[10.5px] text-slate-400 dark:text-zinc-500">
          Peak: {formatCurrency(maxVal, currency)}
        </span>
      </div>

      <div className="relative">
        {/* Clean Floating Tooltip */}
        {hovered && (
          <div
            className="pointer-events-none absolute top-0 z-20 -translate-x-1/2 rounded-[4px] border border-slate-200 dark:border-zinc-700 bg-white/95 dark:bg-[#060E1F]/95 px-2.5 py-1.5 shadow-md text-[11px] whitespace-nowrap"
            style={{
              left: `${Math.min(82, Math.max(18, hoveredPctX))}%`,
            }}
          >
            <div className="font-semibold text-slate-900 dark:text-zinc-100 mb-0.5">
              {hovered.label} · {hovered.ordersCount} order{hovered.ordersCount === 1 ? "" : "s"}
            </div>
            <div className="flex items-center gap-3 font-mono text-[10.5px] tabular-nums">
              <span className="text-[#002B5B] dark:text-sky-300">
                Orders: {formatCurrency(hovered.ordersVolume, currency)}
              </span>
              <span className="text-sky-600 dark:text-[#38BDF8] font-semibold">
                Paid: {formatCurrency(hovered.settledVolume, currency)}
              </span>
            </div>
          </div>
        )}

        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="w-full h-[210px] select-none overflow-visible"
          role="img"
          aria-label="Orders and settled payments grouped bar chart"
        >
          {/* Y-Axis Guide Lines + Explicit Labels */}
          {[0, 0.5, 1].map((ratio) => {
            const y = padT + innerH * (1 - ratio);
            const axisVal = maxVal * ratio;
            return (
              <g key={ratio}>
                <line
                  x1={padL}
                  x2={width - padR}
                  y1={y}
                  y2={y}
                  stroke="currentColor"
                  className="text-slate-200 dark:text-zinc-800"
                  strokeDasharray={ratio === 0 ? undefined : "3 3"}
                  strokeWidth={1}
                />
                <text
                  x={padL - 8}
                  y={y + 3}
                  textAnchor="end"
                  className="fill-slate-400 dark:fill-zinc-500 text-[9.5px] font-mono"
                >
                  {formatCompactAxisValue(axisVal)}
                </text>
              </g>
            );
          })}

          {/* Grouped Side-by-Side Bars (Orders Volume + Settled Paid) */}
          {points.map((p, idx) => {
            const cx = padL + idx * slotW + slotW / 2;
            const ordH = maxVal > 0 ? (Number(p.ordersVolume) / maxVal) * innerH : 0;
            const paidH = maxVal > 0 ? (Number(p.settledVolume) / maxVal) * innerH : 0;
            const isHovered = hoveredIdx === idx;

            const leftBarX = cx - singleBarW - pairGap / 2;
            const rightBarX = cx + pairGap / 2;

            return (
              <g
                key={p.bucketKey}
                onMouseEnter={() => setHoveredIdx(idx)}
                onMouseLeave={() => setHoveredIdx(null)}
                className="cursor-pointer"
              >
                <rect
                  x={padL + idx * slotW}
                  y={padT}
                  width={slotW}
                  height={innerH}
                  fill={isHovered ? "rgba(56, 189, 248, 0.08)" : "transparent"}
                />
                {ordH > 0 && (
                  <rect
                    x={leftBarX}
                    y={padT + innerH - ordH}
                    width={singleBarW}
                    height={Math.max(3, ordH)}
                    rx={2}
                    className="fill-[#002B5B] dark:fill-[#0A4D96] transition-opacity"
                    opacity={isHovered ? 1 : 0.88}
                  />
                )}
                {paidH > 0 && (
                  <rect
                    x={rightBarX}
                    y={padT + innerH - paidH}
                    width={singleBarW}
                    height={Math.max(3, paidH)}
                    rx={2}
                    className="fill-[#38BDF8] transition-opacity"
                    opacity={isHovered ? 1 : 0.92}
                  />
                )}
                {idx % labelStep === 0 && (
                  <text
                    x={cx}
                    y={height - 6}
                    textAnchor="middle"
                    className="fill-slate-400 dark:fill-zinc-500 text-[9.5px] font-mono"
                  >
                    {p.label}
                  </text>
                )}
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
}

function resolveActivityTarget(ev: ActivityEventItem): { label: string; href: string } | null {
  const summary = ev.summary || "";
  const action = (ev.action || "").toUpperCase();
  const uuidMatch = summary.match(
    /\b[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\b/i
  );
  const uuid = uuidMatch?.[0];

  if (
    /Ordin:|STRIPE|PLATA/i.test(summary) ||
    action.includes("PLATA") ||
    action.includes("STRIPE")
  ) {
    return {
      label: "Open Payment Order",
      href: uuid ? `/finance/payment-orders?orderId=${uuid}` : "/finance/payment-orders",
    };
  }
  if (/Factura:/i.test(summary) || action.includes("FACTURA") || action.includes("RECONCILIERE")) {
    return {
      label: "Open 3-Way Match",
      href: uuid ? `/finance/reconciliation-3way?facturaId=${uuid}` : "/finance/invoices",
    };
  }
  if (/Comanda:/i.test(summary) || action.includes("COMANDA")) {
    return {
      label: "Open Purchase Orders",
      href: uuid ? `/procurement/orders/${uuid}` : "/procurement/orders",
    };
  }
  if (/Furnizor:/i.test(summary) || action.includes("FURNIZOR")) {
    return {
      label: "Open Suppliers (AVL)",
      href: "/quality/suppliers",
    };
  }
  if (/NCR/i.test(summary) || action.includes("NCR")) {
    return {
      label: "Open NCR-8D Log",
      href: "/quality/ncr",
    };
  }
  if (/NIR/i.test(summary) || action.includes("NIR")) {
    return {
      label: "Open Goods Receipts (NIR)",
      href: "/finance/nir",
    };
  }
  return null;
}

export function ExecutiveDashboardView() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [selectedActivity, setSelectedActivity] = useState<ActivityEventItem | null>(null);
  const [copiedRaw, setCopiedRaw] = useState(false);
  const { reportingCurrency: globalCurrency, setReportingCurrency: setGlobalCurrency } =
    useCurrency();
  const range = parseRange(searchParams.get("range"));
  const currency = parseCurrency(searchParams.get("currency"), globalCurrency);

  const currentRole = authService.getCurrentRole();
  const isAdmin = isAdminRole(currentRole);
  const canCreateOrder = canPerformAction(currentRole, "po:create");

  const { isTabVisible } = useTabManager();
  const { pins } = useBreadcrumbContext();

  const { data, isLoading, isFetching, error, refetch } = useQuery({
    queryKey: ["dashboard-summary", range, currency],
    queryFn: () => dashboardService.getSummary(range, currency),
    refetchInterval: isTabVisible ? 60000 : false,
    staleTime: 20000,
  });

  const handleRangeChange = (next: DashboardRange) => {
    setSearchParams({ range: next, currency }, { replace: true });
  };

  const handleCurrencyChange = (next: ReportingCurrency) => {
    setGlobalCurrency(next);
    setSearchParams({ range, currency: next }, { replace: true });
  };

  const reportingCurrency = data?.reportingCurrency || currency;
  const fxRateSummary = useMemo(() => {
    if (!data?.fxRates) return null;
    const parts = Object.entries(data.fxRates)
      .filter(
        ([code]) =>
          code !== reportingCurrency &&
          (code === "EUR" || code === "USD" || code === "RON" || code === "GBP")
      )
      .slice(0, 3)
      .map(([code, rate]) => `1 ${code} = ${Number(rate).toFixed(4)} ${reportingCurrency}`);
    return parts.length > 0 ? parts.join(" · ") : null;
  }, [data?.fxRates, reportingCurrency]);

  useSetBreadcrumbMeta(
    {
      statusBadge: data
        ? {
            label:
              data.kpis.operationalAlertsCount > 0
                ? `${range.toUpperCase()} • ${data.kpis.operationalAlertsCount} alerts`
                : `${range.toUpperCase()} • Healthy`,
            variant: data.kpis.operationalAlertsCount > 0 ? "warning" : "success",
            title:
              data.kpis.operationalAlertsCount > 0
                ? `Operational Alerts (${range.toUpperCase()})`
                : `Operations Healthy (${range.toUpperCase()})`,
            category: "Control Tower Telemetry",
            description:
              data.kpis.operationalAlertsCount > 0
                ? `Aggregated live exceptions for the ${range.toUpperCase()} window: ${data.kpis.pendingApprovalOrders} POs pending approval, ${data.kpis.failedPaymentsCount} rejected payments, ${data.kpis.openNcrsCount} open NCR-8D cases, and ${data.kpis.overdueInvoicesCount} overdue invoices.`
                : `No open operational exceptions detected across Procurement, Finance, or Quality Assurance in the ${range.toUpperCase()} window.`,
            actionHint:
              data.kpis.operationalAlertsCount > 0
                ? "Review the Action Queue below or click any KPI card to jump straight to the records requiring action."
                : "All workflows are within SLA thresholds. Switch the range selector to inspect another period.",
          }
        : undefined,
    },
    [data, range]
  );

  const totalStatusCount = useMemo(
    () => (data?.statusDistribution ?? []).reduce((acc, s) => acc + s.count, 0),
    [data?.statusDistribution]
  );

  const computedAov = useMemo(() => {
    if (!data) return 0;
    if (data.kpis.averageOrderValue > 0) return data.kpis.averageOrderValue;
    if (data.kpis.settledPaymentsCount > 0 && data.kpis.settledVolume > 0) {
      return Number((data.kpis.settledVolume / data.kpis.settledPaymentsCount).toFixed(2));
    }
    return 0;
  }, [data]);

  return (
    <ErrorBoundary fallbackTitle="Control Tower Dashboard Error">
      <div className="space-y-4">
        {/* Clean 2-Row Page Header — Controls aligned on subtitle row, zero overlap with global topbar */}
        <div className="space-y-1">
          <h1 className="text-base font-semibold tracking-tight text-slate-900 dark:text-zinc-100">
            Control Tower Dashboard
          </h1>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <p className="text-xs text-slate-500 dark:text-zinc-400">
              Live database telemetry ·{" "}
              {data ? `${data.fromDate} → ${data.toDate}` : "Aggregating ERP metrics..."}
              {fxRateSummary && (
                <span
                  className="ml-2 font-mono text-[10.5px] text-slate-400 dark:text-zinc-500"
                  title={`${data?.fxSource || "FX"} (${data?.fxAsOfDate || ""})`}
                >
                  · FX: {fxRateSummary}
                </span>
              )}
            </p>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <div
                role="group"
                aria-label="Select reporting currency"
                className="inline-flex rounded-[4px] border border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#111113] p-0.5 shadow-sm"
              >
                {CURRENCY_OPTIONS.map((cur) => (
                  <button
                    key={cur}
                    type="button"
                    onClick={() => handleCurrencyChange(cur)}
                    className={cn(
                      "px-2 py-1 text-[10.5px] font-mono font-semibold rounded-[3px] transition-colors cursor-pointer",
                      currency === cur
                        ? "bg-[#002B5B] text-white"
                        : "text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-zinc-100"
                    )}
                  >
                    {cur}
                  </button>
                ))}
              </div>

              <div
                role="group"
                aria-label="Select dashboard period"
                className="inline-flex rounded-[4px] border border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#111113] p-0.5 shadow-sm"
              >
                {RANGE_OPTIONS.map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => handleRangeChange(opt.value)}
                    className={cn(
                      "px-2.5 py-1 text-[11px] font-medium rounded-[3px] transition-colors cursor-pointer",
                      range === opt.value
                        ? "bg-[#002B5B] text-white"
                        : "text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-zinc-100"
                    )}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>

              <Button
                size="sm"
                variant="outline"
                onClick={() => void refetch()}
                disabled={isFetching}
                className="h-7 px-2 gap-1 shadow-sm"
              >
                <RefreshCw
                  className={cn("h-3.5 w-3.5", isFetching && "animate-spin")}
                  strokeWidth={1.5}
                />
                <span className="hidden sm:inline">Refresh</span>
              </Button>

              {canCreateOrder && (
                <Button
                  size="sm"
                  onClick={() => navigate("/procurement/orders/new")}
                  className="h-7 gap-1 shadow-sm"
                >
                  <Plus className="h-3.5 w-3.5" strokeWidth={1.5} />
                  <span>New PO</span>
                </Button>
              )}
            </div>
          </div>
        </div>

        {error && (
          <Alert variant="destructive" title="Dashboard Aggregation Error">
            Unable to load real-time dashboard summary from backend.
          </Alert>
        )}

        {/* Row 1: 4 Real Clickable KPI Cards */}
        {isLoading || !data ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-24 w-full rounded-[4px]" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <KpiCard
              label="Settled Volume (Paid)"
              value={formatCurrency(data.kpis.settledVolume, reportingCurrency)}
              delta={formatDelta(data.kpis.settledDeltaPct)}
              subtext={`${data.kpis.settledPaymentsCount} executed payments · FX converted`}
              onClick={() => navigate("/finance/payment-orders?status=Executat")}
            />

            <KpiCard
              label="Active Purchase Orders"
              value={String(data.kpis.activeOrdersCount)}
              delta={formatDelta(data.kpis.ordersDeltaPct)}
              subtext={`${data.kpis.ordersInRangeCount} created in ${range}`}
              onClick={() => navigate("/procurement/orders")}
            />

            <KpiCard
              label="Payment Success · AOV"
              value={
                data.kpis.paymentSuccessRatePct !== null
                  ? `${data.kpis.paymentSuccessRatePct.toFixed(1)}%`
                  : "N/A"
              }
              subtext={`AOV ${formatCurrency(computedAov, reportingCurrency)} · ${data.kpis.failedPaymentsCount} failed`}
              onClick={() =>
                navigate(
                  data.kpis.failedPaymentsCount > 0
                    ? "/finance/payment-orders?status=RespinsDeBanca"
                    : "/finance/payment-orders"
                )
              }
            />

            <KpiCard
              label="Operational Alerts"
              value={String(data.kpis.operationalAlertsCount)}
              tone={data.kpis.operationalAlertsCount > 0 ? "warning" : "success"}
              subtext={`${data.kpis.pendingApprovalOrders} PO · ${data.kpis.overdueInvoicesCount} inv · ${data.kpis.openNcrsCount} NCR`}
              onClick={() => {
                if (data.kpis.pendingApprovalOrders > 0) {
                  navigate("/procurement/orders?status=Solicitat");
                } else if (data.kpis.overdueInvoicesCount > 0) {
                  navigate("/finance/invoices");
                } else if (data.kpis.openNcrsCount > 0) {
                  navigate("/quality/ncr");
                } else {
                  navigate("/procurement/orders");
                }
              }}
            />
          </div>
        )}

        {/* Row 2: Main Time-Series Chart + Urgent Action Queue */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-3 items-stretch">
          <div className="lg:col-span-2 bg-white dark:bg-[#111113] border border-slate-200 dark:border-zinc-800 rounded-[4px] p-4 shadow-sm flex flex-col justify-between">
            <div className="flex items-center justify-between mb-3">
              <div>
                <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-zinc-200">
                  Orders &amp; Settled Payments Trend
                </h2>
                <p className="text-[11px] text-slate-500 dark:text-zinc-400">
                  Persisted purchase commitments vs. executed treasury disbursements
                </p>
              </div>
              <span className="font-mono text-[10.5px] px-2 py-0.5 rounded-[3px] bg-[#F8FAFC] dark:bg-[#18181B] border border-slate-200 dark:border-zinc-800 text-slate-600 dark:text-zinc-400">
                {range.toUpperCase()}
              </span>
            </div>

            {isLoading || !data ? (
              <Skeleton className="h-[220px] w-full" />
            ) : (
              <TimeSeriesChart
                points={data.timeSeries}
                currency={reportingCurrency}
                currentRange={range}
                onSelect12m={() => handleRangeChange("12m")}
              />
            )}
          </div>

          {/* Urgent Action Queue */}
          <div className="bg-white dark:bg-[#111113] border border-slate-200 dark:border-zinc-800 rounded-[4px] shadow-sm overflow-hidden flex flex-col">
            <div className="flex items-center justify-between px-4 py-2.5 border-b border-slate-200 dark:border-zinc-800 bg-[#F8FAFC] dark:bg-[#18181B]">
              <h2 className="text-[11px] font-semibold uppercase tracking-wider text-slate-700 dark:text-zinc-200 flex items-center gap-1.5">
                <AlertTriangle className="h-3.5 w-3.5 text-amber-500" strokeWidth={1.5} />
                <span>Action Queue ({data?.actionQueue.length ?? 0})</span>
              </h2>
            </div>

            {isLoading || !data ? (
              <div className="p-4 space-y-2">
                <Skeleton className="h-10 w-full" />
                <Skeleton className="h-10 w-full" />
                <Skeleton className="h-10 w-full" />
              </div>
            ) : data.actionQueue.length === 0 ? (
              <div className="p-4 my-auto">
                <TridentEmptyState
                  title="All queues are clear."
                  description="No pending approvals, failed payments, or un-reconciled invoices."
                />
              </div>
            ) : (
              <div className="divide-y divide-slate-200 dark:divide-zinc-800 overflow-y-auto max-h-[280px] flex-1">
                {data.actionQueue.map((item) => (
                  <button
                    key={`${item.kind}-${item.id}`}
                    type="button"
                    onClick={() => navigate(item.href)}
                    className="w-full text-left px-4 py-2.5 hover:bg-slate-50 dark:hover:bg-[#18181B] transition-colors flex items-center justify-between gap-3 text-xs cursor-pointer group"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span
                          className="font-mono font-semibold text-slate-900 dark:text-zinc-100 truncate"
                          title={item.id}
                        >
                          {item.kind === "PAYMENT"
                            ? formatDisplayId(item.id, { prefix: "OP-" })
                            : formatDisplayId(item.reference, { maxLength: 16 })}
                        </span>
                        <StatusBadge status={item.status} />
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-zinc-400 truncate mt-0.5">
                        {item.subtitle}
                      </div>
                    </div>
                    <div className="flex flex-col items-end gap-1 shrink-0">
                      <div className="font-mono text-[12.5px] font-bold text-slate-900 dark:text-zinc-100 tabular-nums">
                        {formatCurrency(item.amount, item.currency || "RON")}
                      </div>
                      <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold bg-[#EFF6FF] text-[#002B5B] group-hover:bg-[#002B5B] group-hover:text-white dark:bg-[#0A4D96]/30 dark:text-[#38BDF8] dark:group-hover:bg-[#38BDF8] dark:group-hover:text-[#020711] transition-colors">
                        {item.kind === "PAYMENT"
                          ? item.status === "RespinsDeBanca"
                            ? "Retry Pay →"
                            : "Pay Now →"
                          : item.kind === "INVOICE"
                            ? "3-Way Match →"
                            : "Open →"}
                      </span>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Row 3: Status Distribution + Recent Activity (intact) + Admin System Health (aligned height) */}
        <div
          className={cn(
            "grid grid-cols-1 gap-3 items-stretch",
            isAdmin && data?.systemHealth ? "lg:grid-cols-3" : "lg:grid-cols-2"
          )}
        >
          {/* Status Distribution */}
          <div className="bg-white dark:bg-[#111113] border border-slate-200 dark:border-zinc-800 rounded-[4px] p-4 shadow-sm flex flex-col">
            <h2 className="text-[11px] font-semibold uppercase tracking-wider text-slate-700 dark:text-zinc-200 mb-3">
              Orders by Status ({totalStatusCount})
            </h2>

            {isLoading || !data ? (
              <div className="space-y-2">
                <Skeleton className="h-7 w-full" />
                <Skeleton className="h-7 w-full" />
                <Skeleton className="h-7 w-full" />
              </div>
            ) : data.statusDistribution.length === 0 ? (
              <div className="text-xs text-slate-500 dark:text-zinc-400 py-4">
                No orders recorded yet.
              </div>
            ) : (
              <div className="space-y-1 flex-1">
                {data.statusDistribution.map((s) => {
                  const pct =
                    totalStatusCount > 0 ? Math.round((s.count / totalStatusCount) * 100) : 0;
                  return (
                    <button
                      key={s.status}
                      type="button"
                      onClick={() =>
                        navigate(`/procurement/orders?status=${encodeURIComponent(s.status)}`)
                      }
                      className="w-full text-left group cursor-pointer space-y-1.5 px-2 py-1.5 -mx-2 rounded-[4px] hover:bg-slate-50 dark:hover:bg-[#18181B] transition-colors"
                    >
                      <div className="flex items-center justify-between text-xs">
                        <span className="flex items-center gap-1.5">
                          <StatusBadge status={s.status} />
                          <span className="font-mono text-[11px] text-slate-500 dark:text-zinc-400">
                            {s.count} ({pct}%)
                          </span>
                        </span>
                        <span className="font-mono text-[11px] font-semibold text-slate-800 dark:text-zinc-200 tabular-nums group-hover:text-[#002B5B] dark:group-hover:text-[#38BDF8]">
                          {formatCurrency(s.totalValue, reportingCurrency)}
                        </span>
                      </div>
                      <div className="h-1.5 w-full bg-slate-100 dark:bg-zinc-800 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-[#002B5B] dark:bg-[#38BDF8] rounded-full transition-all"
                          style={{ width: `${Math.max(3, pct)}%` }}
                        />
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Recent Audit Activity (kept intact, aligned height + shadow-sm) */}
          <div className="bg-white dark:bg-[#111113] border border-slate-200 dark:border-zinc-800 rounded-[4px] shadow-sm overflow-hidden flex flex-col">
            <div className="px-4 py-2.5 border-b border-slate-200 dark:border-zinc-800 bg-[#F8FAFC] dark:bg-[#18181B] flex items-center justify-between">
              <h2 className="text-[11px] font-semibold uppercase tracking-wider text-slate-700 dark:text-zinc-200 flex items-center gap-1.5">
                <Activity
                  className="h-3.5 w-3.5 text-[#002B5B] dark:text-[#38BDF8]"
                  strokeWidth={1.5}
                />
                <span>Recent System Activity</span>
              </h2>
            </div>

            {isLoading || !data ? (
              <div className="p-4 space-y-2">
                <Skeleton className="h-8 w-full" />
                <Skeleton className="h-8 w-full" />
                <Skeleton className="h-8 w-full" />
              </div>
            ) : data.recentActivity.length === 0 ? (
              <div className="p-4 text-xs text-slate-500 dark:text-zinc-400">
                No audit events recorded yet.
              </div>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-zinc-800/70 flex-1 overflow-y-auto">
                {data.recentActivity.map((ev) => (
                  <button
                    key={ev.id}
                    type="button"
                    onClick={() => {
                      setCopiedRaw(false);
                      setSelectedActivity(ev);
                    }}
                    className="w-full text-left px-4 py-2 text-xs hover:bg-slate-50 dark:hover:bg-[#18181B] transition-colors cursor-pointer group"
                    title={ev.summary}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-[11px] font-semibold text-[#002B5B] dark:text-[#38BDF8] truncate group-hover:underline">
                        {ev.action}
                      </span>
                      <span className="inline-flex items-center gap-1 font-mono text-[10px] text-slate-400 dark:text-zinc-500 shrink-0 tabular-nums">
                        <span>{formatRelativeTime(ev.timestamp)}</span>
                        <ChevronRight
                          className="h-3 w-3 text-slate-300 dark:text-zinc-600 group-hover:text-[#002B5B] dark:group-hover:text-[#38BDF8] group-hover:translate-x-0.5 transition-all"
                          strokeWidth={1.75}
                        />
                      </span>
                    </div>
                    <div className="text-[11px] font-mono text-slate-600 dark:text-zinc-400 truncate mt-0.5">
                      {formatTextWithShortIds(ev.summary)}
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Admin System Health & Quick Shortcuts (aligned height + shadow-sm) */}
          {isAdmin && data?.systemHealth && (
            <div className="bg-white dark:bg-[#111113] border border-slate-200 dark:border-zinc-800 rounded-[4px] p-4 shadow-sm flex flex-col justify-between gap-3">
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h2 className="text-[11px] font-semibold uppercase tracking-wider text-slate-700 dark:text-zinc-200 flex items-center gap-1.5">
                    <Server
                      className="h-3.5 w-3.5 text-[#002B5B] dark:text-[#38BDF8]"
                      strokeWidth={1.5}
                    />
                    <span>System Health (Admin)</span>
                  </h2>
                  <span
                    className={cn(
                      "font-mono text-[10px] font-semibold px-1.5 py-0.5 rounded-[3px] border",
                      data.systemHealth.databaseUp
                        ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/20"
                        : "bg-rose-500/10 text-rose-700 dark:text-rose-400 border-rose-500/20"
                    )}
                  >
                    {data.systemHealth.databaseUp ? "DB UP" : "DB DOWN"}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2 text-xs font-mono">
                  <div className="p-2.5 rounded-[4px] bg-[#F8FAFC] dark:bg-[#18181B] border border-slate-200 dark:border-zinc-800">
                    <div className="text-[10px] font-sans text-slate-500 dark:text-zinc-400">
                      DB / API Latency
                    </div>
                    <div className="font-semibold text-slate-900 dark:text-zinc-100 mt-0.5 tabular-nums">
                      {data.systemHealth.dbLatencyMs}ms / {data.systemHealth.apiLatencyMs}ms
                    </div>
                  </div>
                  <div className="p-2.5 rounded-[4px] bg-[#F8FAFC] dark:bg-[#18181B] border border-slate-200 dark:border-zinc-800">
                    <div className="text-[10px] font-sans text-slate-500 dark:text-zinc-400">
                      Stripe Gateway
                    </div>
                    <div className="font-semibold text-slate-900 dark:text-zinc-100 mt-0.5 uppercase">
                      {data.systemHealth.stripeMode}
                    </div>
                  </div>
                </div>

                <div className="text-[11px] font-mono text-slate-500 dark:text-zinc-400 flex flex-wrap gap-x-3 gap-y-1">
                  <span>PO: {data.systemHealth.totalOrders}</span>
                  <span>Pay: {data.systemHealth.totalPaymentOrders}</span>
                  <span>Inv: {data.systemHealth.totalInvoices}</span>
                  <span>AVL: {data.systemHealth.totalSuppliers}</span>
                  <span>Audit: {data.systemHealth.totalAuditLogs}</span>
                </div>
              </div>

              <div className="border-t border-slate-200 dark:border-zinc-800 pt-3 space-y-2">
                <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 dark:text-zinc-500">
                  Quick Shortcuts
                </div>
                <div className="flex flex-wrap gap-1.5">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => navigate("/system/data-rest")}
                    className="h-6 px-2 text-[11px] gap-1"
                  >
                    <Database className="h-3 w-3" strokeWidth={1.5} />
                    <span>HATEOAS Explorer</span>
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => navigate("/finance/payment-orders")}
                    className="h-6 px-2 text-[11px] gap-1"
                  >
                    <CreditCard className="h-3 w-3" strokeWidth={1.5} />
                    <span>Stripe Treasury</span>
                  </Button>
                  {pins.slice(0, 3).map((pin) => (
                    <Button
                      key={pin.id}
                      size="sm"
                      variant="outline"
                      onClick={() => navigate(`${pin.path}${pin.search || ""}`)}
                      className="h-6 px-2 text-[11px] gap-1"
                    >
                      <Star className="h-3 w-3 text-amber-500" strokeWidth={1.5} />
                      <span className="truncate max-w-[110px]">{pin.label}</span>
                    </Button>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
        {/* Audit Activity Detail Inspector Drawer */}
        <SlideOverDrawer
          open={!!selectedActivity}
          onOpenChange={(open) => !open && setSelectedActivity(null)}
          title={selectedActivity ? selectedActivity.action : "Activity Details"}
          description={
            selectedActivity
              ? `Audit Event ${formatDisplayId(selectedActivity.id)} · ${formatRelativeTime(selectedActivity.timestamp)}`
              : ""
          }
        >
          {selectedActivity &&
            (() => {
              const target = resolveActivityTarget(selectedActivity);
              return (
                <div className="space-y-4 text-xs">
                  <div className="border border-slate-200 dark:border-zinc-800 rounded-[4px] divide-y divide-slate-200 dark:divide-zinc-800">
                    <div className="flex items-center justify-between px-3 py-2 gap-3">
                      <span className="text-slate-500 dark:text-zinc-400">Action</span>
                      <span className="font-mono font-semibold text-[#002B5B] dark:text-[#38BDF8]">
                        {selectedActivity.action}
                      </span>
                    </div>
                    <div className="flex items-center justify-between px-3 py-2 gap-3">
                      <span className="text-slate-500 dark:text-zinc-400">Timestamp</span>
                      <span className="font-mono tabular-nums text-slate-900 dark:text-zinc-100">
                        {new Date(selectedActivity.timestamp).toLocaleString("ro-RO")}
                      </span>
                    </div>
                    <div className="flex items-center justify-between px-3 py-2 gap-3">
                      <span className="text-slate-500 dark:text-zinc-400">Event ID</span>
                      <span
                        className="font-mono text-[11px] text-slate-700 dark:text-zinc-300"
                        title={selectedActivity.id}
                      >
                        {formatDisplayId(selectedActivity.id)}
                      </span>
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="text-[10.5px] font-semibold uppercase tracking-wider text-slate-500 dark:text-zinc-400">
                        Full Audit Payload
                      </span>
                      <Button
                        size="sm"
                        variant="ghost"
                        className="h-6 px-2 text-[11px] gap-1"
                        onClick={() => {
                          navigator.clipboard?.writeText(selectedActivity.summary || "");
                          setCopiedRaw(true);
                          window.setTimeout(() => setCopiedRaw(false), 1800);
                        }}
                      >
                        <Copy className="h-3 w-3" strokeWidth={1.5} />
                        <span>{copiedRaw ? "Copied" : "Copy"}</span>
                      </Button>
                    </div>
                    <div className="p-3 rounded-[4px] bg-[#F8FAFC] dark:bg-[#18181B] border border-slate-200 dark:border-zinc-800 font-mono text-[11.5px] text-slate-800 dark:text-zinc-200 break-all leading-relaxed">
                      {selectedActivity.summary}
                    </div>
                  </div>

                  {target && (
                    <Button
                      size="sm"
                      className="w-full gap-1.5"
                      onClick={() => {
                        navigate(target.href);
                        setSelectedActivity(null);
                      }}
                    >
                      <ExternalLink className="h-3.5 w-3.5" strokeWidth={1.5} />
                      <span>{target.label}</span>
                    </Button>
                  )}
                </div>
              );
            })()}
        </SlideOverDrawer>
      </div>
    </ErrorBoundary>
  );
}

function KpiCard({
  label,
  value,
  delta,
  subtext,
  tone,
  onClick,
}: {
  label: string;
  value: string;
  delta?: { text: string; positive: boolean; neutral: boolean };
  subtext: string;
  tone?: "warning" | "success";
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="text-left bg-white dark:bg-[#111113] border border-slate-200 dark:border-zinc-800 hover:border-[#002B5B]/40 dark:hover:border-[#38BDF8]/40 rounded-[4px] p-4 shadow-sm transition-colors cursor-pointer group"
    >
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-zinc-400">
          {label}
        </span>
        <ArrowUpRight
          className="h-3.5 w-3.5 text-slate-300 dark:text-zinc-600 group-hover:text-[#002B5B] dark:group-hover:text-[#38BDF8] transition-colors shrink-0"
          strokeWidth={1.5}
        />
      </div>

      <div className="mt-1.5 flex items-baseline justify-between gap-2">
        <span
          className={cn(
            "text-lg font-bold tracking-tight tabular-nums",
            tone === "warning"
              ? "text-amber-600 dark:text-amber-400"
              : "text-slate-900 dark:text-zinc-100"
          )}
        >
          {value}
        </span>

        {delta && (
          <span
            className={cn(
              "inline-flex items-center gap-0.5 text-[10.5px] font-mono font-semibold px-1.5 py-0.5 rounded-[3px]",
              delta.neutral
                ? "bg-slate-100 text-slate-600 dark:bg-zinc-800 dark:text-zinc-400"
                : delta.positive
                  ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"
                  : "bg-rose-500/10 text-rose-700 dark:text-rose-400"
            )}
          >
            {!delta.neutral &&
              (delta.positive ? (
                <TrendingUp className="h-2.5 w-2.5" strokeWidth={2} />
              ) : (
                <TrendingDown className="h-2.5 w-2.5" strokeWidth={2} />
              ))}
            {delta.text}
          </span>
        )}
      </div>

      <div className="mt-1 text-[11px] text-slate-500 dark:text-zinc-400 truncate">{subtext}</div>
    </button>
  );
}
