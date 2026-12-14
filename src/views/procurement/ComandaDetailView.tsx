import React, { useState } from "react";
import { useParams, useNavigate, useSearchParams, Navigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { authService } from "@/services/authService";
import { comandaService } from "@/services/comandaService";
import { canAccessModule, canPerformAction, getDefaultRouteForRole } from "@/lib/rbac";
import { StatusBadge } from "@/components/domain/StatusBadge";
import { ApprovalWorkflowVisualizer } from "@/components/domain/ApprovalWorkflowVisualizer";
import { WorkflowActionBar } from "@/components/domain/WorkflowActionBar";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { formatCurrency, formatDate, formatDisplayId } from "@/lib/utils";
import {
  Layers,
  Truck,
  Package,
  PackagePlus,
  RefreshCw,
  ArrowLeft,
} from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { TridentEmptyState } from "@/components/ui/TridentEmptyState";
import { furnizorService } from "@/services/furnizorService";
import { TridentShipmentTimeline } from "@/components/domain/TridentShipmentTimeline";
import { PlanificaLotModal } from "@/components/domain/PlanificaLotModal";
import { useComandaWorkflowMutations } from "@/hooks/useComandaWorkflowMutations";
import { useSetBreadcrumbMeta } from "@/context/BreadcrumbContext";
import { useMetadataDictionary } from "@/hooks/useMetadataDictionary";
import { BreadcrumbBadgeVariant } from "@/models/breadcrumb.models";

export function ComandaDetailView() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const currentRole = authService.getCurrentRole();
  const canViewInvoices = canAccessModule(currentRole, "finance_invoices");
  const canViewNir = canAccessModule(currentRole, "finance_nir");
  const canViewSuppliers = canAccessModule(currentRole, "quality_suppliers");
  const canPlanLot = canPerformAction(currentRole, "po:plan_lot");
  const [searchParams, setSearchParams] = useSearchParams();
  const [isPlanificaLotOpen, setIsPlanificaLotOpen] = useState(false);
  const { invalidateComandaContext } = useComandaWorkflowMutations(id);

  const activeTab = searchParams.get("tab") || "linii";
  const handleTabChange = (val: string) => {
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        next.set("tab", val);
        return next;
      },
      { replace: true }
    );
  };

  const {
    data: comanda,
    isLoading,
    error,
    refetch,
  } = useQuery({
    queryKey: ["comandaDetail", id],
    queryFn: () => comandaService.getComandaById(id!),
    enabled: !!id,
  });

  const { data: furnizori = [] } = useQuery({
    queryKey: ["furnizori"],
    queryFn: () => furnizorService.getFurnizori(),
    staleTime: 60000,
    enabled: !comanda?.furnizorDenumire && canViewSuppliers,
    retry: false,
  });

  const { data: cachedComenzi = [] } = useQuery({
    queryKey: ["comenzi"],
    queryFn: () => comandaService.getComenzi(),
    staleTime: 60000,
    enabled: !!id,
  });

  const orderSiblings = React.useMemo(() => {
    if (!id || cachedComenzi.length < 2) return undefined;
    const idx = cachedComenzi.findIndex((c) => c.id === id);
    if (idx === -1) return undefined;
    const currentQuery = searchParams.toString() ? `?${searchParams.toString()}` : "";
    const prevOrder = idx > 0 ? cachedComenzi[idx - 1] : undefined;
    const nextOrder = idx < cachedComenzi.length - 1 ? cachedComenzi[idx + 1] : undefined;
    return {
      prev: prevOrder
        ? {
            id: prevOrder.id,
            label: prevOrder.numarComanda,
            to: `/procurement/orders/${prevOrder.id}${currentQuery}`,
          }
        : undefined,
      next: nextOrder
        ? {
            id: nextOrder.id,
            label: nextOrder.numarComanda,
            to: `/procurement/orders/${nextOrder.id}${currentQuery}`,
          }
        : undefined,
    };
  }, [id, cachedComenzi, searchParams]);

  const orderBadgeVariant: BreadcrumbBadgeVariant = React.useMemo(() => {
    const s = comanda?.stareComanda;
    if (s === "Aprobat" || s === "Receptionat" || s === "Inchis") return "success";
    if (s === "Refuzat" || s === "Anulat") return "danger";
    if (s === "Solicitat" || s === "ReceptionatPartial") return "warning";
    return "info";
  }, [comanda?.stareComanda]);

  const orderCurrency = comanda?.linii?.[0]?.moneda || "RON";

  const estimatedTotal = React.useMemo(() => {
    if (!comanda?.linii) return 0;
    return comanda.linii.reduce(
      (sum, l) => sum + (Number(l.cantitate) || 0) * (Number(l.pretUnitar) || 0),
      0
    );
  }, [comanda?.linii]);

  const { getStatusMeta } = useMetadataDictionary();
  const statusMeta = getStatusMeta(comanda?.stareComanda);

  useSetBreadcrumbMeta(
    {
      label: comanda?.numarComanda,
      isLoading,
      statusBadge: comanda
        ? {
            label: `${statusMeta?.label ?? comanda.stareComanda} • ${formatCurrency(estimatedTotal, orderCurrency)}`,
            variant: orderBadgeVariant,
            title: statusMeta?.label ?? comanda.stareComanda,
            category: statusMeta?.category ?? "Purchase Order",
            description: statusMeta?.description,
            actionHint: statusMeta?.nextAction,
            immutable: statusMeta?.immutable,
            code: comanda.stareComanda,
          }
        : undefined,
      siblings: orderSiblings,
      copyValue: comanda?.numarComanda || id,
    },
    [comanda?.numarComanda, comanda?.stareComanda, statusMeta, isLoading, estimatedTotal, orderCurrency, orderBadgeVariant, orderSiblings, id]
  );

  const furnizor = furnizori.find((f) => f.id === comanda?.furnizorId);
  const supplierName =
    comanda?.furnizorDenumire || furnizor?.denumire || "Approved Vendor (AVL)";
  const supplierCity = comanda?.furnizorLocalitate || furnizor?.localitate || undefined;

  if (isLoading) {
    return (
      <div className="space-y-3 max-w-6xl mx-auto">
        <Skeleton className="h-8 w-56" />
        <Skeleton className="h-24 w-full" />
        <Skeleton className="h-56 w-full" />
      </div>
    );
  }

  if (error || !comanda) {
    const errObj = error as { status?: number; response?: { status?: number }; detail?: string; message?: string };
    const status = errObj?.status || errObj?.response?.status;
    if (status === 403) {
      return <Navigate to={getDefaultRouteForRole(currentRole)} replace />;
    }
    const is404 = status === 404;

    return (
      <div className="max-w-md mx-auto p-4 space-y-3 bg-white dark:bg-[#111113] border border-slate-200 dark:border-zinc-800 rounded-[4px] mt-6">
        <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-zinc-100">
          <span>
            {is404 ? "Purchase Order Not Found (404)" : "Error Loading Order"}
          </span>
        </div>
        <p className="text-xs text-slate-500 dark:text-zinc-400">
          {is404
            ? "Requested purchase order UUID does not exist or has been archived."
            : errObj?.detail || errObj?.message || "Backend communication failed."}
        </p>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={() => navigate("/procurement/orders")}>
            <ArrowLeft className="h-3.5 w-3.5 mr-1" strokeWidth={1.5} />
            <span>Back to Register</span>
          </Button>
          {!is404 && (
            <Button size="sm" onClick={() => refetch()} className="gap-1.5">
              <RefreshCw className="h-3.5 w-3.5" strokeWidth={1.5} />
              <span>Retry</span>
            </Button>
          )}
        </div>
      </div>
    );
  }

  const linii = comanda.linii || [];
  const loturi = comanda.loturi || [];
  const expedieri = comanda.expedieri || [];

  const totalCalculat = linii.reduce(
    (acc, l) => acc + (Number(l.cantitate) || 0) * (Number(l.pretUnitar) || 0),
    0
  );
  const loturiIds = loturi.map((l) => l.idLot);

  return (
    <div className="space-y-3 max-w-6xl mx-auto">
      {/* Contextual Top Bar */}
      <div className="flex items-center justify-between gap-2">
        <Button
          variant="outline"
          size="sm"
          onClick={() => navigate("/procurement/orders")}
          className="gap-1"
        >
          <ArrowLeft className="h-3.5 w-3.5" strokeWidth={1.5} />
          <span>Purchase Orders</span>
        </Button>

        <div className="flex items-center gap-1.5">
          {canViewInvoices && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => navigate("/finance/invoices")}
            >
              Linked Invoices
            </Button>
          )}
          {canViewNir && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => navigate("/finance/nir")}
            >
              Goods Receipts (NIR)
            </Button>
          )}
        </div>
      </div>

      {/* Master Record Header */}
      <div className="bg-white dark:bg-[#111113] border border-slate-200 dark:border-zinc-800 rounded-[4px] p-3 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-200 dark:border-zinc-800 pb-2.5">
          <div>
            <div className="flex items-center gap-2.5">
              <h1 className="text-base font-bold tracking-tight text-slate-900 dark:text-zinc-100 font-mono">
                {comanda.numarComanda}
              </h1>
              <StatusBadge status={comanda.stareComanda} />
            </div>
            <p className="text-xs text-slate-500 dark:text-zinc-400 mt-0.5">
              Vendor: <span className="font-medium text-slate-800 dark:text-zinc-200">{supplierName}</span>
              {supplierCity ? ` (${supplierCity})` : ""} • ID:{" "}
              <span className="font-mono text-[11px]" title={comanda.id}>
                {formatDisplayId(comanda.id)}
              </span>
            </p>
          </div>

          <div className="text-left sm:text-right">
            <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-500 dark:text-zinc-400">
              Total Committed Value
            </div>
            <div className="text-lg font-bold text-slate-900 dark:text-zinc-100 tabular-nums">
              {formatCurrency(totalCalculat, orderCurrency)}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-xs">
          <div>
            <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 dark:text-zinc-500 block">
              Issue Date
            </span>
            <span className="font-medium tabular-nums text-slate-900 dark:text-zinc-100">
              {formatDate(comanda.dataComanda)}
            </span>
          </div>
          <div>
            <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 dark:text-zinc-500 block">
              Requested Delivery
            </span>
            <span className="font-medium tabular-nums text-slate-900 dark:text-zinc-100">
              {formatDate(comanda.dataLivrareCeruta)}
            </span>
          </div>
          <div>
            <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 dark:text-zinc-500 block">
              Vendor Promised Date
            </span>
            <span className="font-medium tabular-nums text-slate-900 dark:text-zinc-100">
              {formatDate(comanda.dataLivrarePromisa)}
            </span>
          </div>
          <div>
            <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 dark:text-zinc-500 block">
              Receiving Warehouse
            </span>
            <span className="font-medium text-slate-900 dark:text-zinc-100">{comanda.depozit}</span>
          </div>
        </div>
      </div>

      <ApprovalWorkflowVisualizer stareComanda={comanda.stareComanda} totalAmount={totalCalculat} />

      <WorkflowActionBar
        comandaId={comanda.id}
        stareComanda={comanda.stareComanda}
        valoareTotala={totalCalculat}
        loturiIds={loturiIds}
        onOpenPlanificaLot={() => setIsPlanificaLotOpen(true)}
        onActionSuccess={() => invalidateComandaContext(comanda.id)}
      />

      {/* Tabbed Detail Grids */}
      <div className="bg-white dark:bg-[#111113] border border-slate-200 dark:border-zinc-800 rounded-[4px] p-3">
        <Tabs value={activeTab} onValueChange={handleTabChange} className="w-full">
          <TabsList>
            <TabsTrigger value="linii" className="gap-1.5">
              <Layers className="h-3.5 w-3.5" strokeWidth={1.5} />
              <span>Line Items ({linii.length})</span>
            </TabsTrigger>
            <TabsTrigger value="expedieri" className="gap-1.5">
              <Truck className="h-3.5 w-3.5" strokeWidth={1.5} />
              <span>Shipments & AWB ({expedieri.length})</span>
            </TabsTrigger>
            <TabsTrigger value="loturi" className="gap-1.5">
              <Package className="h-3.5 w-3.5" strokeWidth={1.5} />
              <span>Planned Lots ({loturi.length})</span>
            </TabsTrigger>
          </TabsList>

          {/* TAB 1: LINES */}
          <TabsContent value="linii">
            <div className="overflow-x-auto border border-slate-200 dark:border-zinc-800 rounded-[4px]">
              <table className="w-full text-xs tabular-nums border-collapse">
                <thead className="bg-[#F1F5F9] dark:bg-[#18181B] text-slate-500 dark:text-zinc-400 text-[11px] uppercase tracking-wider text-left border-b border-slate-200 dark:border-zinc-800">
                  <tr>
                    <th className="px-2.5 py-1.5 font-semibold w-10">#</th>
                    <th className="px-2.5 py-1.5 font-semibold">SKU</th>
                    <th className="px-2.5 py-1.5 font-semibold text-right">Ordered Qty</th>
                    <th className="px-2.5 py-1.5 font-semibold">UoM</th>
                    <th className="px-2.5 py-1.5 font-semibold text-right">Unit Price</th>
                    <th className="px-2.5 py-1.5 font-semibold text-right">Line Subtotal</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-zinc-800">
                  {linii.map((l, idx) => (
                    <tr key={idx} className="hover:bg-[#F1F5F9] dark:hover:bg-[#18181B]">
                      <td className="px-2.5 py-1.5 text-slate-400 dark:text-zinc-500 font-mono">
                        {idx + 1}
                      </td>
                      <td className="px-2.5 py-1.5 font-mono font-semibold text-slate-900 dark:text-zinc-100">
                        {l.codMaterial}
                      </td>
                      <td className="px-2.5 py-1.5 text-right font-medium">{l.cantitate}</td>
                      <td className="px-2.5 py-1.5 font-mono text-slate-600 dark:text-zinc-400">
                        {l.unitateMasura}
                      </td>
                      <td className="px-2.5 py-1.5 text-right">
                        {formatCurrency(l.pretUnitar, l.moneda || "RON")}
                      </td>
                      <td className="px-2.5 py-1.5 text-right font-semibold text-slate-900 dark:text-zinc-100">
                        {formatCurrency(l.cantitate * l.pretUnitar, l.moneda || "RON")}
                      </td>
                    </tr>
                  ))}
                  {linii.length === 0 && (
                    <tr>
                      <td colSpan={6} className="p-3 text-center text-slate-500 dark:text-zinc-400">
                        No order lines recorded.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </TabsContent>

          {/* TAB 2: SHIPMENTS */}
          <TabsContent value="expedieri" className="space-y-3">
            <TridentShipmentTimeline
              comanda={comanda}
              supplierName={supplierName}
              supplierCity={supplierCity}
            />

            {expedieri.length > 0 ? (
              <div className="overflow-x-auto border border-slate-200 dark:border-zinc-800 rounded-[4px]">
                <table className="w-full text-xs tabular-nums border-collapse">
                  <thead className="bg-[#F1F5F9] dark:bg-[#18181B] text-slate-500 dark:text-zinc-400 text-[11px] uppercase tracking-wider text-left border-b border-slate-200 dark:border-zinc-800">
                    <tr>
                      <th className="px-2.5 py-1.5 font-semibold">Carrier</th>
                      <th className="px-2.5 py-1.5 font-semibold">AWB #</th>
                      <th className="px-2.5 py-1.5 font-semibold">Dispatch Date</th>
                      <th className="px-2.5 py-1.5 font-semibold">Included Lots</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 dark:divide-zinc-800">
                    {expedieri.map((exp, idx) => (
                      <tr key={idx} className="hover:bg-[#F1F5F9] dark:hover:bg-[#18181B]">
                        <td className="px-2.5 py-1.5 font-medium text-slate-900 dark:text-zinc-100">
                          {exp.transportator}
                        </td>
                        <td className="px-2.5 py-1.5 font-mono font-semibold text-[#002B5B] dark:text-sky-300">
                          {exp.nrAwb}
                        </td>
                        <td className="px-2.5 py-1.5 text-slate-600 dark:text-zinc-400">
                          {formatDate(exp.dataExpediere)}
                        </td>
                        <td className="px-2.5 py-1.5 font-mono text-slate-600 dark:text-zinc-400">
                          {exp.loturiIds && exp.loturiIds.length > 0 ? (
                            <span className="inline-flex gap-1 flex-wrap">
                              {exp.loturiIds.map((lid, lidx) => (
                                <span
                                  key={lidx}
                                  title={lid}
                                  className="px-1.5 py-0.5 bg-slate-100 dark:bg-zinc-800 rounded-[2px] text-[11px]"
                                >
                                  {formatDisplayId(lid)}
                                </span>
                              ))}
                            </span>
                          ) : (
                            <span>All order lots</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <TridentEmptyState
                title="No shipments registered for this order."
                description="Use the workflow bar to record AWB dispatch."
              />
            )}
          </TabsContent>

          {/* TAB 3: LOTS */}
          <TabsContent value="loturi" className="space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-zinc-400">
                Lot Traceability ({loturi.length})
              </span>
              {canPlanLot && (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setIsPlanificaLotOpen(true)}
                  className="gap-1.5"
                >
                  <PackagePlus className="h-3.5 w-3.5" strokeWidth={1.5} />
                  <span>Plan Lot</span>
                </Button>
              )}
            </div>

            <div className="overflow-x-auto border border-slate-200 dark:border-zinc-800 rounded-[4px]">
              <table className="w-full text-xs tabular-nums border-collapse">
                <thead className="bg-[#F1F5F9] dark:bg-[#18181B] text-slate-500 dark:text-zinc-400 text-[11px] uppercase tracking-wider text-left border-b border-slate-200 dark:border-zinc-800">
                  <tr>
                    <th className="px-2.5 py-1.5 font-semibold">Lot Code</th>
                    <th className="px-2.5 py-1.5 font-semibold">SKU</th>
                    <th className="px-2.5 py-1.5 font-semibold text-right">Quantity</th>
                    <th className="px-2.5 py-1.5 font-semibold">Prod Date</th>
                    <th className="px-2.5 py-1.5 font-semibold">Exp Date</th>
                    <th className="px-2.5 py-1.5 font-semibold">Quality State</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-zinc-800">
                  {loturi.map((lot, idx) => (
                    <tr key={idx} className="hover:bg-[#F1F5F9] dark:hover:bg-[#18181B]">
                      <td className="px-2.5 py-1.5 font-mono font-semibold text-slate-900 dark:text-zinc-100">
                        {lot.codLot}
                      </td>
                      <td className="px-2.5 py-1.5 font-mono">{lot.codMaterial}</td>
                      <td className="px-2.5 py-1.5 text-right font-medium">
                        {lot.cantitate} {lot.unitateMasura}
                      </td>
                      <td className="px-2.5 py-1.5">{formatDate(lot.dataProductie)}</td>
                      <td className="px-2.5 py-1.5">{formatDate(lot.dataExpirare)}</td>
                      <td className="px-2.5 py-1.5">
                        <StatusBadge status={lot.stareLot} />
                      </td>
                    </tr>
                  ))}
                  {loturi.length === 0 && (
                    <tr>
                      <td colSpan={6} className="p-3">
                        <TridentEmptyState
                          title="No physical lots planned."
                          description="Plan a lot before warehouse dock reception."
                          primaryAction={
                            canPlanLot
                              ? {
                                  label: "Plan Lot",
                                  onClick: () => setIsPlanificaLotOpen(true),
                                }
                              : undefined
                          }
                        />
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </TabsContent>
        </Tabs>
      </div>

      <PlanificaLotModal
        comandaId={comanda.id}
        linii={linii}
        isOpen={isPlanificaLotOpen}
        onOpenChange={setIsPlanificaLotOpen}
        onSuccess={() => invalidateComandaContext(comanda.id)}
      />
    </div>
  );
}
