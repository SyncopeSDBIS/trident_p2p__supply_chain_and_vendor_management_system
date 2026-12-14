import React, { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigate, useSearchParams } from "react-router-dom";
import { comandaService } from "@/services/comandaService";
import { authService } from "@/services/authService";
import { canAccessModule, canPerformAction, MODULE_ROLES } from "@/lib/rbac";
import { ComandaListItemDTO } from "@/models/comanda.models";
import { DataTable } from "@/components/domain/DataTable";
import { KpiStrip } from "@/components/domain/KpiStrip";
import { StatusBadge } from "@/components/domain/StatusBadge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { SlideOverDrawer } from "@/components/ui/slide-over-drawer";
import { Alert } from "@/components/ui/alert";
import { useUiStore } from "@/store/useUiStore";
import { formatCurrency, formatDate, formatDisplayId } from "@/lib/utils";
import { Skeleton } from "@/components/ui/skeleton";
import { ColumnDef } from "@tanstack/react-table";
import { Plus, Eye, ExternalLink, Pencil, X } from "lucide-react";

export function ComandaListView() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const pushToast = useUiStore((s) => s.pushToast);
  const [searchParams, setSearchParams] = useSearchParams();
  const statusFilter = searchParams.get("status");
  const currentRole = authService.getCurrentRole();
  const canCreateOrder = canPerformAction(currentRole, "po:create");
  const canViewSuppliers = canAccessModule(currentRole, "quality_suppliers");
  const [selectedOrder, setSelectedOrder] = useState<ComandaListItemDTO | null>(null);
  const [editingOrder, setEditingOrder] = useState(false);
  const [editDepozit, setEditDepozit] = useState("");
  const [editDeliveryDate, setEditDeliveryDate] = useState("");

  const updateOrderMutation = useMutation({
    mutationFn: ({
      id,
      depozit,
      dataLivrareCeruta,
    }: {
      id: string;
      depozit: string;
      dataLivrareCeruta: string;
    }) => comandaService.updateComanda(id, { depozit, dataLivrareCeruta }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["comenzi"] });
      queryClient.invalidateQueries({ queryKey: ["comanda", selectedOrder?.id] });
      setEditingOrder(false);
      if (selectedOrder) {
        setSelectedOrder({
          ...selectedOrder,
          depozit: editDepozit,
          dataLivrareCeruta: editDeliveryDate,
        });
      }
      pushToast({
        variant: "success",
        title: "Purchase Order Updated",
        description: "Warehouse and target delivery date saved.",
      });
    },
    onError: (err: any) => {
      pushToast({
        variant: "error",
        title: "Update Rejected",
        description: err?.detail || err?.error || "Unable to modify order.",
      });
    },
  });

  const {
    data: comenzi = [],
    isLoading,
    error,
  } = useQuery({
    queryKey: ["comenzi"],
    queryFn: () => comandaService.getComenzi(),
  });

  const { data: selectedOrderDetail, isLoading: isLoadingDetail } = useQuery({
    queryKey: ["comanda", selectedOrder?.id],
    queryFn: () => comandaService.getComandaById(selectedOrder!.id),
    enabled: !!selectedOrder?.id,
    staleTime: 30000,
  });

  const filteredComenzi = useMemo(() => {
    if (!statusFilter) return comenzi;
    return comenzi.filter((c) => String(c.stareComanda) === statusFilter);
  }, [comenzi, statusFilter]);

  const clearStatusFilter = () => {
    const next = new URLSearchParams(searchParams);
    next.delete("status");
    setSearchParams(next, { replace: true });
  };

  const totalOrders = comenzi.length;
  const pendingApproval = comenzi.filter((c) => c.stareComanda === "Solicitat").length;
  const inTransit = comenzi.filter((c) =>
    ["Confirmat", "Expediat"].includes(c.stareComanda)
  ).length;
  const receivedOrClosed = comenzi.filter((c) =>
    ["Receptionat", "Inchis"].includes(c.stareComanda)
  ).length;

  const kpis = [
    { label: "Total Active Orders", value: totalOrders, subtext: "P2P Register" },
    {
      label: "Pending Approval",
      value: pendingApproval,
      delta: pendingApproval > 0 ? "Action Required" : "Clear",
      isPositive: pendingApproval === 0,
    },
    { label: "In Transit / Dispatched", value: inTransit, subtext: "Active AWB" },
    {
      label: "Received / Closed",
      value: receivedOrClosed,
      isPositive: true,
      subtext: "Completed NIR",
    },
  ];

  const columns: ColumnDef<ComandaListItemDTO>[] = [
    {
      accessorKey: "numarComanda",
      header: "Order #",
      cell: ({ row }) => (
        <span className="font-mono text-[12px] font-semibold text-slate-900 dark:text-zinc-100">
          {row.original.numarComanda}
        </span>
      ),
    },
    {
      accessorKey: "dataComanda",
      header: "Order Date",
      cell: ({ row }) => (
        <span className="tabular-nums text-slate-600 dark:text-zinc-400">
          {formatDate(row.original.dataComanda)}
        </span>
      ),
    },
    {
      accessorKey: "dataLivrareCeruta",
      header: "Delivery Target",
      cell: ({ row }) => (
        <span className="tabular-nums text-slate-600 dark:text-zinc-400">
          {formatDate(row.original.dataLivrareCeruta)}
        </span>
      ),
    },
    {
      accessorKey: "depozit",
      header: "Warehouse",
      cell: ({ row }) => (
        <span className="truncate max-w-[200px] block">{row.original.depozit}</span>
      ),
    },
    {
      accessorKey: "numarLinii",
      header: () => <div className="text-right">Lines</div>,
      cell: ({ row }) => (
        <div className="text-right tabular-nums font-medium">{row.original.numarLinii}</div>
      ),
    },
    {
      accessorKey: "valoareTotalaEstimata",
      header: () => <div className="text-right">Total Value</div>,
      cell: ({ row }) => (
        <div className="text-right font-semibold text-slate-900 dark:text-zinc-100 tabular-nums">
          {formatCurrency(row.original.valoareTotalaEstimata, row.original.moneda || "RON")}
        </div>
      ),
    },
    {
      accessorKey: "stareComanda",
      header: "Status",
      cell: ({ row }) => <StatusBadge status={row.original.stareComanda} />,
    },
    {
      id: "actions",
      header: () => <div className="text-right">Actions</div>,
      cell: ({ row }) => (
        <div className="flex items-center justify-end gap-1">
          <Button
            variant="ghost"
            size="sm"
            onClick={(e) => {
              e.stopPropagation();
              setSelectedOrder(row.original);
            }}
            className="h-6 px-2 text-[11px] gap-1"
          >
            <Eye className="h-3 w-3" strokeWidth={1.5} />
            <span>Inspect</span>
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={(e) => {
              e.stopPropagation();
              navigate(`/procurement/orders/${row.original.id}`);
            }}
            className="h-6 px-2 text-[11px] gap-1"
          >
            <ExternalLink className="h-3 w-3" strokeWidth={1.5} />
            <span>Open</span>
          </Button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-3">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <h1 className="text-base font-semibold tracking-tight text-slate-900 dark:text-zinc-100">
            Purchase Orders Register
          </h1>
          <p className="text-xs text-slate-500 dark:text-zinc-400">
            P2P order ledger, threshold approvals, and lot traceability
          </p>
        </div>
        {canCreateOrder && (
          <Button size="sm" onClick={() => navigate("/procurement/orders/new")} className="gap-1.5">
            <Plus className="h-3.5 w-3.5" strokeWidth={1.5} />
            <span>New Purchase Order</span>
          </Button>
        )}
      </div>

      <KpiStrip items={kpis} />

      {error && (
        <Alert variant="destructive" title="Server Communication Error">
          Unable to retrieve purchase orders from backend. Verify API availability.
        </Alert>
      )}

      <DataTable
        columns={columns}
        data={filteredComenzi}
        loading={isLoading}
        searchPlaceholder="Filter by PO #, warehouse, status..."
        onRowClick={(order) => setSelectedOrder(order)}
        externalScopedFilters={
          statusFilter
            ? [
                {
                  columnId: "stareComanda",
                  label: "Status",
                  value: statusFilter,
                  onClear: clearStatusFilter,
                },
              ]
            : undefined
        }
        emptyTitle="No purchase orders found."
        emptyDescription="Create a purchase order or adjust active filters."
        emptyPrimaryAction={
          canCreateOrder
            ? {
                label: "New Purchase Order",
                href: "/procurement/orders/new",
                allowedRoles: [...MODULE_ROLES.procurement_create],
              }
            : undefined
        }
        emptySecondaryAction={
          canViewSuppliers
            ? {
                label: "View AVL Suppliers",
                href: "/quality/suppliers",
              }
            : undefined
        }
      />

      <SlideOverDrawer
        open={!!selectedOrder}
        onOpenChange={(open) => {
          if (!open) {
            setSelectedOrder(null);
            setEditingOrder(false);
          }
        }}
        title={selectedOrder ? `PO Inspector • ${selectedOrder.numarComanda}` : ""}
        description={selectedOrder ? `ID: ${formatDisplayId(selectedOrder.id)}` : ""}
      >
        {selectedOrder && (
          <div className="space-y-4 text-xs">
            <div className="flex items-center justify-between px-3 py-2 bg-[#F8FAFC] dark:bg-[#18181B] rounded-[4px] border border-slate-200 dark:border-zinc-800">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-zinc-400">
                Current Status
              </span>
              <div className="flex items-center gap-2">
                <StatusBadge status={selectedOrder.stareComanda} />
                {canCreateOrder && selectedOrder.stareComanda === "Solicitat" && !editingOrder && (
                  <Button
                    size="sm"
                    variant="outline"
                    className="h-6 px-2 text-[11px] gap-1"
                    onClick={() => {
                      setEditDepozit(selectedOrder.depozit || "");
                      setEditDeliveryDate((selectedOrder.dataLivrareCeruta || "").slice(0, 10));
                      setEditingOrder(true);
                    }}
                  >
                    <Pencil className="h-3 w-3" strokeWidth={1.5} />
                    <span>Edit</span>
                  </Button>
                )}
              </div>
            </div>

            {editingOrder && (
              <div className="p-3 rounded-[4px] border border-[#002B5B]/25 dark:border-[#38BDF8]/30 bg-[#EFF6FF]/50 dark:bg-[#0A4D96]/15 space-y-2.5">
                <div className="text-[10.5px] font-semibold uppercase tracking-wider text-[#002B5B] dark:text-[#38BDF8]">
                  Edit Draft Purchase Order (Solicitat)
                </div>
                <div className="space-y-1">
                  <label className="block text-[11px] font-medium text-slate-600 dark:text-zinc-300">
                    Destination Warehouse
                  </label>
                  <Input
                    value={editDepozit}
                    onChange={(e) => setEditDepozit(e.target.value)}
                    className="h-7 text-xs bg-white dark:bg-[#111113]"
                  />
                </div>
                <div className="space-y-1">
                  <label className="block text-[11px] font-medium text-slate-600 dark:text-zinc-300">
                    Target Delivery Date
                  </label>
                  <Input
                    type="date"
                    value={editDeliveryDate}
                    onChange={(e) => setEditDeliveryDate(e.target.value)}
                    className="h-7 text-xs bg-white dark:bg-[#111113]"
                  />
                </div>
                <div className="flex items-center justify-end gap-1.5 pt-1">
                  <Button
                    size="sm"
                    variant="ghost"
                    className="h-7"
                    onClick={() => setEditingOrder(false)}
                  >
                    Cancel
                  </Button>
                  <Button
                    size="sm"
                    className="h-7"
                    disabled={updateOrderMutation.isPending || !editDepozit.trim()}
                    onClick={() =>
                      updateOrderMutation.mutate({
                        id: selectedOrder.id,
                        depozit: editDepozit.trim(),
                        dataLivrareCeruta: editDeliveryDate,
                      })
                    }
                  >
                    {updateOrderMutation.isPending ? "Saving..." : "Save Changes"}
                  </Button>
                </div>
              </div>
            )}

            <div className="border border-slate-200 dark:border-zinc-800 rounded-[4px] divide-y divide-slate-200 dark:divide-zinc-800">
              {selectedOrderDetail?.furnizorDenumire && (
                <div className="flex justify-between gap-2 px-3 py-2">
                  <span className="text-slate-500 dark:text-zinc-400 shrink-0">Vendor</span>
                  <span className="font-medium text-slate-900 dark:text-zinc-100 text-right truncate">
                    {selectedOrderDetail.furnizorDenumire}
                    {selectedOrderDetail.furnizorLocalitate
                      ? ` (${selectedOrderDetail.furnizorLocalitate})`
                      : ""}
                  </span>
                </div>
              )}
              <div className="flex justify-between px-3 py-2">
                <span className="text-slate-500 dark:text-zinc-400">Order / Target / Promised</span>
                <span className="font-medium tabular-nums text-slate-900 dark:text-zinc-100">
                  {formatDate(selectedOrder.dataComanda)} ·{" "}
                  {formatDate(selectedOrder.dataLivrareCeruta)}
                  {selectedOrder.dataLivrarePromisa
                    ? ` · ${formatDate(selectedOrder.dataLivrarePromisa)}`
                    : ""}
                </span>
              </div>
              <div className="flex justify-between px-3 py-2">
                <span className="text-slate-500 dark:text-zinc-400">Destination Warehouse</span>
                <span className="font-medium text-slate-900 dark:text-zinc-100">
                  {selectedOrder.depozit}
                </span>
              </div>
              <div className="flex justify-between px-3 py-2">
                <span className="text-slate-500 dark:text-zinc-400">Estimated Total</span>
                <span className="font-semibold text-slate-900 dark:text-zinc-100 tabular-nums">
                  {formatCurrency(
                    selectedOrder.valoareTotalaEstimata,
                    selectedOrder.moneda || "RON"
                  )}
                </span>
              </div>
            </div>

            {/* Real Order Line Items */}
            <div className="border border-slate-200 dark:border-zinc-800 rounded-[4px] overflow-hidden">
              <div className="px-3 py-1.5 bg-[#F8FAFC] dark:bg-[#18181B] border-b border-slate-200 dark:border-zinc-800 text-[10.5px] font-semibold uppercase tracking-wider text-slate-500 dark:text-zinc-400">
                Line Items ({selectedOrderDetail?.linii.length ?? selectedOrder.numarLinii})
              </div>
              {isLoadingDetail ? (
                <div className="p-3 space-y-2">
                  <Skeleton className="h-5 w-full" />
                  <Skeleton className="h-5 w-full" />
                </div>
              ) : selectedOrderDetail && selectedOrderDetail.linii.length > 0 ? (
                <table className="w-full text-xs tabular-nums">
                  <thead className="bg-[#F1F5F9] dark:bg-[#18181B] text-[10px] uppercase text-slate-500 dark:text-zinc-400">
                    <tr>
                      <th className="px-2.5 py-1 text-left">SKU</th>
                      <th className="px-2.5 py-1 text-right">Qty</th>
                      <th className="px-2.5 py-1 text-right">Unit Price</th>
                      <th className="px-2.5 py-1 text-right">Subtotal</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 dark:divide-zinc-800">
                    {selectedOrderDetail.linii.map((l, idx) => (
                      <tr key={idx}>
                        <td className="px-2.5 py-1.5 font-mono font-medium">{l.codMaterial}</td>
                        <td className="px-2.5 py-1.5 text-right">
                          {l.cantitate} {l.unitateMasura}
                        </td>
                        <td className="px-2.5 py-1.5 text-right text-slate-600 dark:text-zinc-400">
                          {formatCurrency(l.pretUnitar, l.moneda || "RON")}
                        </td>
                        <td className="px-2.5 py-1.5 text-right font-semibold">
                          {formatCurrency(
                            Number(l.cantitate) * Number(l.pretUnitar),
                            l.moneda || "RON"
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              ) : (
                <div className="px-3 py-2 text-slate-400 dark:text-zinc-500">
                  No line items recorded.
                </div>
              )}
            </div>

            {/* Real Lots & Shipments */}
            {selectedOrderDetail && selectedOrderDetail.loturi.length > 0 && (
              <div className="border border-slate-200 dark:border-zinc-800 rounded-[4px] overflow-hidden">
                <div className="px-3 py-1.5 bg-[#F8FAFC] dark:bg-[#18181B] border-b border-slate-200 dark:border-zinc-800 text-[10.5px] font-semibold uppercase tracking-wider text-slate-500 dark:text-zinc-400">
                  Traceability Lots ({selectedOrderDetail.loturi.length})
                </div>
                <div className="divide-y divide-slate-200 dark:divide-zinc-800">
                  {selectedOrderDetail.loturi.map((lot) => (
                    <div
                      key={lot.idLot}
                      className="px-3 py-2 flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <div className="font-mono font-semibold text-slate-900 dark:text-zinc-100">
                          {lot.codLot} · {lot.codMaterial}
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-zinc-400 tabular-nums">
                          Received {lot.cantitatePrimita} / {lot.cantitate} {lot.unitateMasura}
                        </div>
                      </div>
                      <StatusBadge status={lot.stareLot} />
                    </div>
                  ))}
                </div>
              </div>
            )}

            {selectedOrderDetail && selectedOrderDetail.expedieri.length > 0 && (
              <div className="border border-slate-200 dark:border-zinc-800 rounded-[4px] overflow-hidden">
                <div className="px-3 py-1.5 bg-[#F8FAFC] dark:bg-[#18181B] border-b border-slate-200 dark:border-zinc-800 text-[10.5px] font-semibold uppercase tracking-wider text-slate-500 dark:text-zinc-400">
                  Shipments &amp; AWB ({selectedOrderDetail.expedieri.length})
                </div>
                <div className="divide-y divide-slate-200 dark:divide-zinc-800">
                  {selectedOrderDetail.expedieri.map((exp, idx) => (
                    <div key={idx} className="px-3 py-2 flex items-center justify-between gap-2">
                      <span className="font-medium text-slate-900 dark:text-zinc-100">
                        {exp.transportator} · <span className="font-mono">{exp.nrAwb}</span>
                      </span>
                      <span className="tabular-nums text-slate-500 dark:text-zinc-400">
                        {formatDate(exp.dataExpediere)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <Button
              size="sm"
              className="w-full gap-1.5"
              onClick={() => {
                navigate(`/procurement/orders/${selectedOrder.id}`);
                setSelectedOrder(null);
              }}
            >
              <ExternalLink className="h-3.5 w-3.5" strokeWidth={1.5} />
              <span>Open Full Order Dossier</span>
            </Button>
          </div>
        )}
      </SlideOverDrawer>
    </div>
  );
}
