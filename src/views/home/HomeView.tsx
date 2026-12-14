import React from "react";
import { useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { BrandLogo } from "@/components/brand/BrandLogo";
import { KpiStrip } from "@/components/domain/KpiStrip";
import { StatusBadge } from "@/components/domain/StatusBadge";
import { Button } from "@/components/ui/button";
import { authService } from "@/services/authService";
import { comandaService } from "@/services/comandaService";
import { useCurrency } from "@/context/CurrencyContext";
import { facturaService } from "@/services/facturaService";
import { calitateService } from "@/services/calitateService";
import {
  canAccessModule,
  canPerformAction,
  CanonicalRole,
  getRoleCode,
  getRoleLabel,
  hasRole,
  MODULE_ROLES,
} from "@/lib/rbac";
import { formatCurrency, formatDate, formatDisplayId } from "@/lib/utils";
import {
  FileText,
  Receipt,
  Scale,
  Users,
  Warehouse,
  Archive,
  BarChart3,
  Database,
  ArrowUpRight,
  ShieldCheck,
  Plus,
} from "lucide-react";

interface ModuleDirectoryItem {
  id: string;
  code: string;
  title: string;
  scope: string;
  href: string;
  icon: React.ReactNode;
  metric?: string;
  allowedRoles?: readonly CanonicalRole[];
}

export function HomeView() {
  const navigate = useNavigate();
  const currentRole = authService.getCurrentRole();
  const currentUsername = authService.getCurrentUsername();

  const canOrders = canAccessModule(currentRole, "procurement_orders");
  const canInvoices = canAccessModule(currentRole, "finance_invoices");
  const canNcrs = canAccessModule(currentRole, "quality_ncr");
  const canInspections = canAccessModule(currentRole, "quality_inspections");

  const { data: comenzi = [] } = useQuery({
    queryKey: ["home-comenzi-count"],
    queryFn: () => comandaService.getComenzi(),
    staleTime: 30000,
    enabled: canOrders,
  });

  const { data: facturi = [] } = useQuery({
    queryKey: ["facturi"],
    queryFn: () => facturaService.getFacturi(),
    staleTime: 30000,
    enabled: canInvoices,
  });

  const { data: facturiScadente = [] } = useQuery({
    queryKey: ["home-facturi-scadente-count"],
    queryFn: () => facturaService.getFacturiScadente(),
    staleTime: 30000,
    enabled: canInvoices,
  });

  const { data: ncrs = [] } = useQuery({
    queryKey: ["home-ncrs-count"],
    queryFn: () => calitateService.getNcrs(),
    staleTime: 30000,
    enabled: canNcrs,
  });

  const { data: inspectii = [] } = useQuery({
    queryKey: ["home-inspectii-count"],
    queryFn: () => calitateService.getInspectii(),
    staleTime: 30000,
    enabled: canInspections,
  });

  const { reportingCurrency, fxSnapshot: fxRates, isLoadingFx, convertToReporting } = useCurrency();

  const pendingOrders = comenzi.filter(
    (c) => c.stareComanda === "Solicitat" || (c as { stare?: string }).stare === "Solicitat"
  );
  const pendingInvoices = facturi.filter(
    (f) => f.stareFactura === "Inregistrata" || f.stareFactura === "BlocataDiscrepante"
  );
  const openNcrs = ncrs.filter(
    (n) => n.stareNcr !== "Inchis" && (n as { stare?: string }).stare !== "INCHIS"
  );
  const hasAllRates = comenzi.every(
    (c) => convertToReporting(c.valoareTotalaEstimata, c.moneda) !== null
  );
  const totalCommitted = hasAllRates
    ? comenzi.reduce(
        (acc, c) => acc + (convertToReporting(c.valoareTotalaEstimata, c.moneda) ?? 0),
        0
      )
    : null;

  const kpis = [
    ...(canOrders
      ? [
          {
            label: "Committed PO Volume",
            value:
              totalCommitted !== null
                ? formatCurrency(totalCommitted, reportingCurrency)
                : isLoadingFx
                  ? "Loading FX..."
                  : "FX Unavailable",
            subtext: fxRates
              ? `${comenzi.length} orders · ${fxRates.source} (${fxRates.asOfDate})`
              : `${comenzi.length} orders · awaiting FX rates`,
          },
          {
            label: "Pending Approvals",
            value: pendingOrders.length,
            delta: pendingOrders.length > 0 ? "Action Required" : "Clear",
            isPositive: pendingOrders.length === 0,
          },
        ]
      : []),
    ...(canInvoices
      ? [
          {
            label: "AP Due / Unmatched",
            value: facturiScadente.length,
            delta: pendingInvoices.length > 0 ? `${pendingInvoices.length} in queue` : "Reconciled",
            isPositive: facturiScadente.length === 0 && pendingInvoices.length === 0,
          },
        ]
      : []),
    ...(canNcrs || canInspections
      ? [
          {
            label: "Open NCR-8D / AQL",
            value: `${openNcrs.length} / ${inspectii.length}`,
            delta: openNcrs.length > 0 ? "Exceptions" : "Compliant",
            isPositive: openNcrs.length === 0,
          },
        ]
      : []),
  ];

  const modules: ModuleDirectoryItem[] = [
    {
      id: "comenzi",
      code: "PO",
      title: "Purchase Orders",
      scope: "Order lifecycle, threshold approvals, lot scheduling",
      href: "/procurement/orders",
      icon: <FileText className="w-3.5 h-3.5" strokeWidth={1.5} />,
      metric: canOrders ? `${comenzi.length} orders` : undefined,
      allowedRoles: MODULE_ROLES.procurement_orders,
    },
    {
      id: "facturi",
      code: "AP",
      title: "Invoices Payable",
      scope: "Vendor invoices, payment schedules, discrepancy holds",
      href: "/finance/invoices",
      icon: <Receipt className="w-3.5 h-3.5" strokeWidth={1.5} />,
      metric: canInvoices ? `${facturi.length} invoices` : undefined,
      allowedRoles: MODULE_ROLES.finance_invoices,
    },
    {
      id: "reconciliere",
      code: "3WM",
      title: "3-Way Match Reconciliation",
      scope: "PO ↔ Goods Receipt (NIR) ↔ Invoice variance verification",
      href: "/finance/reconciliation-3way",
      icon: <Scale className="w-3.5 h-3.5" strokeWidth={1.5} />,
      metric: canInvoices ? `${pendingInvoices.length} pending` : undefined,
      allowedRoles: MODULE_ROLES.finance_reconciliation,
    },
    {
      id: "calitate",
      code: "AVL",
      title: "Suppliers & Quality",
      scope: "Approved Vendor List, ISO 2859-1 AQL sampling, NCR-8D",
      href: "/quality/suppliers",
      icon: <Users className="w-3.5 h-3.5" strokeWidth={1.5} />,
      metric: canNcrs ? `${openNcrs.length} open NCR` : undefined,
      allowedRoles: MODULE_ROLES.quality_suppliers,
    },
    {
      id: "inspectii",
      code: "AQL",
      title: "AQL Inspections Queue",
      scope: "Sample defect recording and automated lot disposition",
      href: "/quality/inspections",
      icon: <ShieldCheck className="w-3.5 h-3.5" strokeWidth={1.5} />,
      metric: canInspections ? `${inspectii.length} lots` : undefined,
      allowedRoles: MODULE_ROLES.quality_inspections,
    },
    {
      id: "receptie",
      code: "NIR",
      title: "Goods Receipts (NIR)",
      scope: "Warehouse dock receiving & outbox-generated NIR ledger",
      href: "/finance/nir",
      icon: <Warehouse className="w-3.5 h-3.5" strokeWidth={1.5} />,
      allowedRoles: MODULE_ROLES.finance_nir,
    },
    {
      id: "documente",
      code: "DMS",
      title: "Document Archive",
      scope: "Immutable attachments for POs, invoices, and NCR dossiers",
      href: "/system/documents",
      icon: <Archive className="w-3.5 h-3.5" strokeWidth={1.5} />,
      allowedRoles: MODULE_ROLES.system_documents,
    },
    {
      id: "dashboard",
      code: "LEDGER",
      title: "Executive Dashboard",
      scope: "Consolidated P2P commitments, AP aging & compliance",
      href: "/dashboard",
      icon: <BarChart3 className="w-3.5 h-3.5" strokeWidth={1.5} />,
      allowedRoles: MODULE_ROLES.dashboard,
    },
    {
      id: "admin",
      code: "HAL",
      title: "Spring Data REST Explorer",
      scope: "Richardson Level 3 hypermedia inspection & audit endpoints",
      href: "/system/data-rest",
      icon: <Database className="w-3.5 h-3.5" strokeWidth={1.5} />,
      allowedRoles: MODULE_ROLES.system_datarest,
    },
  ];

  const visibleModules = modules.filter((m) => hasRole(currentRole, m.allowedRoles));
  const showAnyQueue = canOrders || canInvoices || canNcrs;

  return (
    <div className="space-y-4">
      {/* Executive Command Header Strip */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 bg-white dark:bg-[#111113] border border-slate-200 dark:border-zinc-800 rounded-[4px] px-4 py-3">
        <div className="flex items-center gap-4">
          <BrandLogo variant="kinetic-inline" subtitle="OPERATIONAL COMMAND CENTER" />
          <div className="hidden sm:block h-8 w-px bg-slate-200 dark:bg-zinc-800" />
          <div className="hidden sm:grid grid-cols-2 gap-6 text-xs">
            <div>
              <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 dark:text-zinc-500">
                Operator
              </div>
              <div className="font-mono text-slate-800 dark:text-zinc-200 truncate max-w-[180px]">
                {currentUsername}
              </div>
            </div>
            <div>
              <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 dark:text-zinc-500">
                Active Role
              </div>
              <div className="font-mono text-slate-800 dark:text-zinc-200 truncate max-w-[220px]">
                {getRoleCode(currentRole)} • {getRoleLabel(currentRole)}
              </div>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {canPerformAction(currentRole, "po:create") && (
            <Button
              size="sm"
              onClick={() => navigate("/procurement/orders/new")}
              className="gap-1.5"
            >
              <Plus className="h-3.5 w-3.5" strokeWidth={1.5} />
              <span>New Purchase Order</span>
            </Button>
          )}
        </div>
      </div>

      {/* 1-Row KPI Strip (strictly authorized metrics only) */}
      {kpis.length > 0 && <KpiStrip items={kpis} />}

      {/* Operational Queues (strictly rendered per authorized module) */}
      {showAnyQueue && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">
          {canOrders && (
            <div className="bg-white dark:bg-[#111113] border border-slate-200 dark:border-zinc-800 rounded-[4px] overflow-hidden">
              <div className="flex items-center justify-between px-3 py-2 border-b border-slate-200 dark:border-zinc-800 bg-[#F8FAFC] dark:bg-[#18181B]">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-600 dark:text-zinc-300">
                  Pending PO Approvals ({pendingOrders.length})
                </span>
                <button
                  type="button"
                  onClick={() => navigate("/procurement/orders")}
                  className="text-[11px] font-medium text-[#002B5B] dark:text-sky-400 hover:underline cursor-pointer"
                >
                  Register
                </button>
              </div>
              <div className="divide-y divide-slate-200 dark:divide-zinc-800">
                {pendingOrders.slice(0, 5).map((po) => (
                  <button
                    key={po.id}
                    type="button"
                    onClick={() => navigate(`/procurement/orders/${po.id}`)}
                    className="w-full text-left px-3 py-2 flex items-center justify-between gap-2 hover:bg-[#F1F5F9] dark:hover:bg-[#18181B] transition-colors duration-100 cursor-pointer group"
                  >
                    <div className="min-w-0">
                      <div className="font-mono text-xs font-semibold text-slate-900 dark:text-zinc-100 truncate group-hover:text-[#002B5B] dark:group-hover:text-[#38BDF8]">
                        {po.numarComanda}
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-zinc-400 truncate">
                        {po.depozit} • {formatDate(po.dataComanda)}
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <div className="text-right">
                        <div className="text-xs font-semibold tabular-nums text-slate-900 dark:text-zinc-100">
                          {formatCurrency(po.valoareTotalaEstimata, po.moneda || "RON")}
                        </div>
                        <StatusBadge status={po.stareComanda} />
                      </div>
                      <ArrowUpRight
                        className="h-3.5 w-3.5 text-slate-300 dark:text-zinc-600 group-hover:text-[#002B5B] dark:group-hover:text-[#38BDF8] transition-colors"
                        strokeWidth={1.75}
                      />
                    </div>
                  </button>
                ))}
                {pendingOrders.length === 0 && (
                  <div className="px-3 py-4 text-xs text-slate-500 dark:text-zinc-400">
                    No purchase orders pending approval.
                  </div>
                )}
              </div>
            </div>
          )}

          {canInvoices && (
            <div className="bg-white dark:bg-[#111113] border border-slate-200 dark:border-zinc-800 rounded-[4px] overflow-hidden">
              <div className="flex items-center justify-between px-3 py-2 border-b border-slate-200 dark:border-zinc-800 bg-[#F8FAFC] dark:bg-[#18181B]">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-600 dark:text-zinc-300">
                  3-Way Match Queue ({pendingInvoices.length})
                </span>
                <button
                  type="button"
                  onClick={() => navigate("/finance/reconciliation-3way")}
                  className="text-[11px] font-medium text-[#002B5B] dark:text-sky-400 hover:underline cursor-pointer"
                >
                  Wizard
                </button>
              </div>
              <div className="divide-y divide-slate-200 dark:divide-zinc-800">
                {pendingInvoices.slice(0, 5).map((inv) => (
                  <button
                    key={inv.id}
                    type="button"
                    onClick={() => navigate(`/finance/reconciliation-3way?facturaId=${inv.id}`)}
                    className="w-full text-left px-3 py-2 flex items-center justify-between gap-2 hover:bg-[#F1F5F9] dark:hover:bg-[#18181B] transition-colors duration-100 cursor-pointer group"
                  >
                    <div className="min-w-0">
                      <div className="font-mono text-xs font-semibold text-slate-900 dark:text-zinc-100 truncate group-hover:text-[#002B5B] dark:group-hover:text-[#38BDF8]">
                        {inv.serieSiNumar}
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-zinc-400 tabular-nums">
                        Due: {formatDate(inv.dataScadenta)}
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <div className="text-right">
                        <div className="text-xs font-semibold tabular-nums text-slate-900 dark:text-zinc-100">
                          {formatCurrency(inv.valoareTotala, inv.moneda || "RON")}
                        </div>
                        <StatusBadge status={inv.stareFactura} />
                      </div>
                      <ArrowUpRight
                        className="h-3.5 w-3.5 text-slate-300 dark:text-zinc-600 group-hover:text-[#002B5B] dark:group-hover:text-[#38BDF8] transition-colors"
                        strokeWidth={1.75}
                      />
                    </div>
                  </button>
                ))}
                {pendingInvoices.length === 0 && (
                  <div className="px-3 py-4 text-xs text-slate-500 dark:text-zinc-400">
                    All registered invoices are reconciled.
                  </div>
                )}
              </div>
            </div>
          )}

          {canNcrs && (
            <div className="bg-white dark:bg-[#111113] border border-slate-200 dark:border-zinc-800 rounded-[4px] overflow-hidden">
              <div className="flex items-center justify-between px-3 py-2 border-b border-slate-200 dark:border-zinc-800 bg-[#F8FAFC] dark:bg-[#18181B]">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-600 dark:text-zinc-300">
                  Exception Alerts • NCR-8D ({openNcrs.length})
                </span>
                <button
                  type="button"
                  onClick={() => navigate("/quality/ncr")}
                  className="text-[11px] font-medium text-[#002B5B] dark:text-sky-400 hover:underline cursor-pointer"
                >
                  NCR Log
                </button>
              </div>
              <div className="divide-y divide-slate-200 dark:divide-zinc-800">
                {openNcrs.slice(0, 5).map((ncr) => (
                  <button
                    key={ncr.idNcr}
                    type="button"
                    onClick={() => navigate("/quality/ncr")}
                    className="w-full text-left px-3 py-2 flex items-center justify-between gap-2 hover:bg-[#F1F5F9] dark:hover:bg-[#18181B] transition-colors duration-100 cursor-pointer group"
                  >
                    <div className="min-w-0">
                      <div
                        className="font-mono text-xs font-semibold text-slate-900 dark:text-zinc-100 group-hover:text-[#002B5B] dark:group-hover:text-[#38BDF8]"
                        title={ncr.idNcr}
                      >
                        {formatDisplayId(ncr.idNcr, { prefix: "NCR-" })}
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-zinc-400 truncate">
                        {ncr.cauzaRadacina || "Root cause under investigation"}
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <div className="text-right">
                        <div className="text-[11px] font-mono text-slate-500 dark:text-zinc-400 tabular-nums">
                          {formatDate(ncr.termen)}
                        </div>
                        <StatusBadge status={ncr.stareNcr} />
                      </div>
                      <ArrowUpRight
                        className="h-3.5 w-3.5 text-slate-300 dark:text-zinc-600 group-hover:text-[#002B5B] dark:group-hover:text-[#38BDF8] transition-colors"
                        strokeWidth={1.75}
                      />
                    </div>
                  </button>
                ))}
                {openNcrs.length === 0 && (
                  <div className="px-3 py-4 text-xs text-slate-500 dark:text-zinc-400">
                    No open non-conformance exceptions.
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Dense ERP Module Directory */}
      <div className="bg-white dark:bg-[#111113] border border-slate-200 dark:border-zinc-800 rounded-[4px] overflow-hidden">
        <div className="flex items-center justify-between px-3 py-2 border-b border-slate-200 dark:border-zinc-800 bg-[#F8FAFC] dark:bg-[#18181B]">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-600 dark:text-zinc-300">
            Authorized ERP Modules
          </span>
          <span className="text-[11px] font-mono text-slate-500 dark:text-zinc-400 tabular-nums">
            {visibleModules.length} active
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 divide-y md:divide-y-0 md:gap-px bg-slate-200 dark:bg-zinc-800">
          {visibleModules.map((mod) => (
            <button
              key={mod.id}
              type="button"
              onClick={() => navigate(mod.href)}
              className="group bg-white dark:bg-[#111113] hover:bg-[#F1F5F9] dark:hover:bg-[#18181B] p-3 text-left transition-colors duration-100 flex items-start justify-between gap-2 cursor-pointer"
            >
              <div className="min-w-0 space-y-1">
                <div className="flex items-center gap-2">
                  <span className="text-slate-500 dark:text-zinc-400">{mod.icon}</span>
                  <span className="font-mono text-[10px] font-semibold px-1 py-0.5 rounded-[2px] bg-slate-100 dark:bg-zinc-800 text-slate-600 dark:text-zinc-300">
                    {mod.code}
                  </span>
                  <span className="text-[13px] font-semibold text-slate-900 dark:text-zinc-100 truncate">
                    {mod.title}
                  </span>
                </div>
                <p className="text-xs text-slate-500 dark:text-zinc-400 truncate">{mod.scope}</p>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                {mod.metric && (
                  <span className="text-[11px] font-mono text-slate-500 dark:text-zinc-400 tabular-nums">
                    {mod.metric}
                  </span>
                )}
                <ArrowUpRight
                  className="w-3.5 h-3.5 text-slate-400 group-hover:text-[#002B5B] dark:group-hover:text-sky-300"
                  strokeWidth={1.5}
                />
              </div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
