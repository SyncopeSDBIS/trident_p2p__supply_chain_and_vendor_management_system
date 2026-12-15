import React, { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { facturaService } from "@/services/facturaService";
import { comandaService } from "@/services/comandaService";
import { furnizorService } from "@/services/furnizorService";
import { authService } from "@/services/authService";
import { canAccessModule, canPerformAction, MODULE_ROLES } from "@/lib/rbac";
import {
  FacturaListItemDTO,
  inregistreazaFacturaSchema,
  InregistreazaFacturaFormData,
} from "@/models/factura.models";
import { DataTable } from "@/components/domain/DataTable";
import { KpiStrip } from "@/components/domain/KpiStrip";
import { StatusBadge } from "@/components/domain/StatusBadge";
import { Button } from "@/components/ui/button";
import { SlideOverDrawer } from "@/components/ui/slide-over-drawer";
import { Input } from "@/components/ui/input";
import { Alert } from "@/components/ui/alert";
import { Skeleton } from "@/components/ui/skeleton";
import { formatCurrency, formatDate, formatDisplayId } from "@/lib/utils";
import { ColumnDef } from "@tanstack/react-table";
import {
  Plus,
  Scale,
  Eye,
  ExternalLink,
  RotateCcw,
  ShieldCheck,
  Pencil,
  Trash2,
} from "lucide-react";
import { useUiStore } from "@/store/useUiStore";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { ProblemDetail } from "@/models/problem-detail.models";
import { useCurrency } from "@/context/CurrencyContext";

export function FacturaListView() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const pushToast = useUiStore((s) => s.pushToast);
  const { supportedCurrencies } = useCurrency();
  const currentRole = authService.getCurrentRole();
  const canCreateInvoice = canPerformAction(currentRole, "invoice:create");
  const canReadOrders = canAccessModule(currentRole, "procurement_orders");
  const canReadSuppliers = canAccessModule(currentRole, "quality_suppliers");
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [selectedInvoice, setSelectedInvoice] = useState<FacturaListItemDTO | null>(null);
  const [errorProblem, setErrorProblem] = useState<ProblemDetail | null>(null);

  const {
    data: facturi = [],
    isLoading,
    error,
  } = useQuery({
    queryKey: ["facturi"],
    queryFn: () => facturaService.getFacturi(),
  });

  const { data: comenzi = [] } = useQuery({
    queryKey: ["comenzi"],
    queryFn: () => comandaService.getComenzi(),
    enabled: canReadOrders,
  });

  const { data: furnizori = [] } = useQuery({
    queryKey: ["furnizori"],
    queryFn: () => furnizorService.getFurnizori(),
    enabled: canReadSuppliers,
  });

  const { data: selectedInvoiceDetail, isLoading: isLoadingInvoiceDetail } = useQuery({
    queryKey: ["facturaDetalii", selectedInvoice?.id],
    queryFn: () => facturaService.getFacturaById(selectedInvoice!.id),
    enabled: !!selectedInvoice?.id,
    staleTime: 30000,
  });

  const totalFacturi = facturi.length;
  const reconciliate = facturi.filter((f) => f.stareFactura === "Reconciliata").length;
  const inAsteptare = facturi.filter((f) => f.stareFactura === "Inregistrata").length;
  const blocate = facturi.filter((f) => f.stareFactura === "BlocataDiscrepante").length;

  const kpis = [
    { label: "Registered Invoices", value: totalFacturi, subtext: "AP Ledger" },
    {
      label: "Pending 3-Way Match",
      value: inAsteptare,
      delta: inAsteptare > 0 ? "Queue" : "Clear",
      isPositive: inAsteptare === 0,
    },
    {
      label: "Reconciled",
      value: reconciliate,
      isPositive: true,
      subtext: "Ready for Disbursement",
    },
    {
      label: "Blocked / Discrepancy",
      value: blocate,
      delta: blocate > 0 ? "Variance >2%" : "0",
      isPositive: blocate === 0,
    },
  ];

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isDirty },
  } = useForm<InregistreazaFacturaFormData>({
    resolver: zodResolver(inregistreazaFacturaSchema),
    defaultValues: {
      serie: "",
      numar: "",
      dataEmitere: new Date().toISOString().split("T")[0],
      dataScadenta: new Date(Date.now() + 30 * 86400000).toISOString().split("T")[0],
      moneda: "RON",
      materialCod: "",
      cantitate: 1,
      unitate: "PCS",
      pretUnitar: 0,
    },
  });

  const createMutation = useMutation({
    mutationFn: (data: InregistreazaFacturaFormData) => facturaService.inregistreazaFactura(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["facturi"] });
      setDrawerOpen(false);
      reset();
      pushToast({
        variant: "success",
        title: "Invoice Registered",
        description: "Vendor invoice added and queued for 3-Way Match.",
      });
    },
    onError: (err: ProblemDetail) => {
      setErrorProblem(err);
      pushToast({
        variant: "error",
        title: err?.title || "Invoice Registration Failed",
        description: err?.detail || err?.error || "Verify invoice fields and try again.",
      });
    },
  });

  const updateInvoiceMutation = useMutation({
    mutationFn: ({ id, dataScadenta }: { id: string; dataScadenta: string }) =>
      facturaService.actualizeazaFactura(id, dataScadenta),
    onSuccess: (_res, vars) => {
      queryClient.invalidateQueries({ queryKey: ["facturi"] });
      if (selectedInvoice) {
        setSelectedInvoice({ ...selectedInvoice, dataScadenta: vars.dataScadenta });
      }
      pushToast({
        variant: "success",
        title: "Invoice Updated",
        description: `Due date updated to ${vars.dataScadenta}.`,
      });
    },
    onError: (err: any) => {
      pushToast({
        variant: "error",
        title: "Update Failed",
        description: err?.detail || err?.error || "Unable to update invoice due date.",
      });
    },
  });

  const deleteInvoiceMutation = useMutation({
    mutationFn: (id: string) => facturaService.stergeFactura(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["facturi"] });
      setSelectedInvoice(null);
      pushToast({
        variant: "success",
        title: "Invoice Deleted",
        description: "Unpaid invoice removed from Accounts Payable.",
      });
    },
    onError: (err: any) => {
      pushToast({
        variant: "error",
        title: "Delete Failed",
        description:
          err?.detail ||
          err?.error ||
          "Unable to delete invoice (already paid or linked to payment orders).",
      });
    },
  });

  const resolveDisputeMutation = useMutation({
    mutationFn: ({ id, motiv }: { id: string; motiv?: string }) =>
      facturaService.rezolvaContestatie(id, motiv),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["facturi"] });
      setSelectedInvoice(null);
      pushToast({
        variant: "success",
        title: "Dispute Resolved",
        description: "Invoice returned to In Verification for 3-Way Match.",
      });
    },
  });

  const overrideApproveMutation = useMutation({
    mutationFn: ({ id, motiv }: { id: string; motiv: string }) =>
      facturaService.aprobaCuOverride(id, motiv),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["facturi"] });
      setSelectedInvoice(null);
      pushToast({
        variant: "success",
        title: "Invoice Approved (Variance Override)",
        description: "Audit reason logged. Invoice is cleared for Payment Order creation.",
      });
    },
  });

  const columns: ColumnDef<FacturaListItemDTO>[] = [
    {
      accessorKey: "serieSiNumar",
      header: "Invoice #",
      cell: ({ row }) => (
        <span className="font-mono text-[12px] font-semibold text-slate-900 dark:text-zinc-100">
          {row.original.serieSiNumar}
        </span>
      ),
    },
    {
      accessorKey: "dataEmitere",
      header: "Issue Date",
      cell: ({ row }) => (
        <span className="tabular-nums text-slate-600 dark:text-zinc-400">
          {formatDate(row.original.dataEmitere)}
        </span>
      ),
    },
    {
      accessorKey: "dataScadenta",
      header: "Due Date",
      cell: ({ row }) => (
        <span className="tabular-nums text-slate-600 dark:text-zinc-400">
          {formatDate(row.original.dataScadenta)}
        </span>
      ),
    },
    {
      accessorKey: "valoareTotala",
      header: () => <div className="text-right">Total Amount</div>,
      cell: ({ row }) => (
        <div className="text-right font-semibold text-slate-900 dark:text-zinc-100 tabular-nums">
          {formatCurrency(row.original.valoareTotala, row.original.moneda || "RON")}
        </div>
      ),
    },
    {
      accessorKey: "restDePlata",
      header: () => <div className="text-right">Balance Due</div>,
      cell: ({ row }) => (
        <div className="text-right tabular-nums text-slate-700 dark:text-zinc-300">
          {formatCurrency(row.original.restDePlata, row.original.moneda || "RON")}
        </div>
      ),
    },
    {
      accessorKey: "stareFactura",
      header: "Status",
      cell: ({ row }) => <StatusBadge status={row.original.stareFactura} />,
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
              setSelectedInvoice(row.original);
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
              navigate(`/finance/reconciliation-3way?facturaId=${row.original.id}`);
            }}
            className="h-6 px-2 text-[11px] gap-1"
          >
            <Scale className="h-3 w-3" strokeWidth={1.5} />
            <span>3-Way Match</span>
          </Button>
        </div>
      ),
    },
  ];

  const handleOpenChange = (open: boolean) => {
    if (!open && isDirty) {
      if (!window.confirm("Discard unsaved invoice entry?")) {
        return;
      }
    }
    if (!open) {
      reset();
      setErrorProblem(null);
    }
    setDrawerOpen(open);
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <h1 className="text-base font-semibold tracking-tight text-slate-900 dark:text-zinc-100">
            Invoices Payable Register
          </h1>
          <p className="text-xs text-slate-500 dark:text-zinc-400">
            Accounts payable ledger, 3-way matching, and treasury disbursement queue
          </p>
        </div>
        {canCreateInvoice && (
          <Button
            size="sm"
            onClick={() => {
              reset();
              setErrorProblem(null);
              setDrawerOpen(true);
            }}
            className="gap-1.5"
          >
            <Plus className="h-3.5 w-3.5" strokeWidth={1.5} />
            <span>Register Invoice</span>
          </Button>
        )}
      </div>

      <KpiStrip items={kpis} />

      {error && (
        <Alert variant="destructive" title="Server Communication Error">
          Unable to load vendor invoices from backend.
        </Alert>
      )}

      <DataTable
        columns={columns}
        data={facturi}
        loading={isLoading}
        onRowClick={(inv) => setSelectedInvoice(inv)}
        searchPlaceholder="Filter invoices by number, amount, status..."
        emptyTitle="No invoices found."
        emptyDescription="Register an invoice or adjust active filters."
        emptyPrimaryAction={{
          label: "Open 3-Way Match",
          href: "/finance/reconciliation-3way",
          allowedRoles: [...MODULE_ROLES.finance_reconciliation],
        }}
        emptySecondaryAction={
          canCreateInvoice
            ? {
                label: "Register Invoice",
                onClick: () => setDrawerOpen(true),
                allowedRoles: [...MODULE_ROLES.finance_invoices],
              }
            : undefined
        }
      />

      {/* Row Inspector Drawer */}
      <SlideOverDrawer
        open={!!selectedInvoice}
        onOpenChange={(open) => !open && setSelectedInvoice(null)}
        title={selectedInvoice ? `Invoice Inspector • ${selectedInvoice.serieSiNumar}` : ""}
        description={selectedInvoice ? `UUID: ${selectedInvoice.id}` : ""}
      >
        {selectedInvoice && (
          <div className="space-y-4 text-xs">
            <div className="flex items-center justify-between px-3 py-2 bg-[#F8FAFC] dark:bg-[#18181B] rounded-[4px] border border-slate-200 dark:border-zinc-800">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-zinc-400">
                AP Status
              </span>
              <StatusBadge status={selectedInvoice.stareFactura} />
            </div>

            {selectedInvoiceDetail?.furnizorBlocat && (
              <Alert variant="destructive" title="Vendor Hold Active">
                Disbursements to this vendor are currently blocked by compliance/quality hold.
              </Alert>
            )}

            <div className="border border-slate-200 dark:border-zinc-800 rounded-[4px] divide-y divide-slate-200 dark:divide-zinc-800">
              {(() => {
                const vendor = furnizori.find((f) => f.id === selectedInvoice.furnizorId);
                const linkedPo = comenzi.find((c) => c.id === selectedInvoice.comandaId);
                return (
                  <>
                    <div className="flex justify-between gap-2 px-3 py-2">
                      <span className="text-slate-500 dark:text-zinc-400">Vendor</span>
                      <span className="font-medium text-right truncate">
                        {vendor ? vendor.denumire : formatDisplayId(selectedInvoice.furnizorId)}
                      </span>
                    </div>
                    <div className="flex justify-between px-3 py-2">
                      <span className="text-slate-500 dark:text-zinc-400">Linked PO</span>
                      <button
                        type="button"
                        onClick={() => {
                          navigate(`/procurement/orders/${selectedInvoice.comandaId}`);
                          setSelectedInvoice(null);
                        }}
                        className="inline-flex items-center gap-1 font-mono text-[11.5px] font-semibold text-[#002B5B] dark:text-[#38BDF8] hover:underline cursor-pointer"
                        title={selectedInvoice.comandaId}
                      >
                        <span>
                          {linkedPo
                            ? linkedPo.numarComanda
                            : formatDisplayId(selectedInvoice.comandaId)}
                        </span>
                        <ExternalLink className="h-3 w-3" strokeWidth={1.5} />
                      </button>
                    </div>
                  </>
                );
              })()}
              <div className="flex justify-between px-3 py-2">
                <span className="text-slate-500 dark:text-zinc-400">Issue / Due Date</span>
                <span className="font-medium tabular-nums">
                  {formatDate(selectedInvoice.dataEmitere)} →{" "}
                  {formatDate(selectedInvoice.dataScadenta)}
                </span>
              </div>
              {selectedInvoiceDetail && (
                <>
                  <div className="flex justify-between px-3 py-2">
                    <span className="text-slate-500 dark:text-zinc-400">Net (ex-VAT)</span>
                    <span className="font-medium tabular-nums">
                      {formatCurrency(
                        selectedInvoiceDetail.valoareFaraTva,
                        selectedInvoice.moneda || "RON"
                      )}
                    </span>
                  </div>
                  <div className="flex justify-between px-3 py-2">
                    <span className="text-slate-500 dark:text-zinc-400">VAT Amount</span>
                    <span className="font-medium tabular-nums">
                      {formatCurrency(
                        selectedInvoiceDetail.valoareTva,
                        selectedInvoice.moneda || "RON"
                      )}
                    </span>
                  </div>
                </>
              )}
              <div className="flex justify-between px-3 py-2">
                <span className="text-slate-500 dark:text-zinc-400">Gross Total</span>
                <span className="font-semibold tabular-nums">
                  {formatCurrency(selectedInvoice.valoareTotala, selectedInvoice.moneda || "RON")}
                </span>
              </div>
              <div className="flex justify-between px-3 py-2">
                <span className="text-slate-500 dark:text-zinc-400">Paid / Balance Due</span>
                <span className="font-semibold tabular-nums">
                  {formatCurrency(selectedInvoice.sumaPlatita, selectedInvoice.moneda || "RON")} /{" "}
                  {formatCurrency(selectedInvoice.restDePlata, selectedInvoice.moneda || "RON")}
                </span>
              </div>
            </div>

            {/* Real Invoice Line Items */}
            <div className="border border-slate-200 dark:border-zinc-800 rounded-[4px] overflow-hidden">
              <div className="px-3 py-1.5 bg-[#F8FAFC] dark:bg-[#18181B] border-b border-slate-200 dark:border-zinc-800 text-[10.5px] font-semibold uppercase tracking-wider text-slate-500 dark:text-zinc-400">
                Billed Lines ({selectedInvoiceDetail?.linii.length ?? 0})
              </div>
              {isLoadingInvoiceDetail ? (
                <div className="p-3 space-y-2">
                  <Skeleton className="h-5 w-full" />
                  <Skeleton className="h-5 w-full" />
                </div>
              ) : selectedInvoiceDetail && selectedInvoiceDetail.linii.length > 0 ? (
                <table className="w-full text-xs tabular-nums">
                  <thead className="bg-[#F1F5F9] dark:bg-[#18181B] text-[10px] uppercase text-slate-500 dark:text-zinc-400">
                    <tr>
                      <th className="px-2.5 py-1 text-left">SKU</th>
                      <th className="px-2.5 py-1 text-right">Qty</th>
                      <th className="px-2.5 py-1 text-right">Unit Price</th>
                      <th className="px-2.5 py-1 text-right">VAT</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 dark:divide-zinc-800">
                    {selectedInvoiceDetail.linii.map((l, idx) => (
                      <tr key={idx}>
                        <td className="px-2.5 py-1.5 font-mono font-medium">{l.codMaterial}</td>
                        <td className="px-2.5 py-1.5 text-right">
                          {l.cantitate} {l.unitateMasura}
                        </td>
                        <td className="px-2.5 py-1.5 text-right font-semibold">
                          {formatCurrency(
                            l.pretUnitar,
                            l.moneda || selectedInvoice.moneda || "RON"
                          )}
                        </td>
                        <td className="px-2.5 py-1.5 text-right text-slate-500 dark:text-zinc-400">
                          {Math.round(Number(l.cotaTva || 0) * 100)}%
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              ) : (
                <div className="px-3 py-2 text-slate-400 dark:text-zinc-500">
                  No invoice lines recorded.
                </div>
              )}
            </div>

            <div className="space-y-2">
              {canCreateInvoice && selectedInvoice.stareFactura === "Contestata" && (
                <Button
                  size="sm"
                  variant="outline"
                  className="w-full gap-1.5"
                  disabled={resolveDisputeMutation.isPending}
                  onClick={() => {
                    const motiv = window.prompt(
                      "Resolve vendor dispute and resume 3-Way Match verification? Enter note:",
                      "Vendor clarification / credit note received"
                    );
                    if (motiv !== null) {
                      resolveDisputeMutation.mutate({
                        id: selectedInvoice.id,
                        motiv: motiv.trim() || undefined,
                      });
                    }
                  }}
                >
                  <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.5} />
                  <span>Resolve Dispute & Resume 3-Way Match</span>
                </Button>
              )}

              {canCreateInvoice && selectedInvoice.stareFactura === "Blocata" && (
                <Button
                  size="sm"
                  variant="outline"
                  className="w-full gap-1.5 text-amber-700 dark:text-amber-400"
                  disabled={overrideApproveMutation.isPending}
                  onClick={() => {
                    const motiv = window.prompt(
                      "Approve Blocked invoice via Variance Override? Mandatory audit justification:",
                      "Approved commercial variance (freight / minor unit difference)"
                    );
                    if (motiv && motiv.trim()) {
                      overrideApproveMutation.mutate({
                        id: selectedInvoice.id,
                        motiv: motiv.trim(),
                      });
                    }
                  }}
                >
                  <ShieldCheck className="h-3.5 w-3.5" strokeWidth={1.5} />
                  <span>Approve with Variance Override</span>
                </Button>
              )}

              <Button
                size="sm"
                className="w-full gap-1.5"
                onClick={() => {
                  navigate(`/finance/reconciliation-3way?facturaId=${selectedInvoice.id}`);
                  setSelectedInvoice(null);
                }}
              >
                <Scale className="h-3.5 w-3.5" strokeWidth={1.5} />
                <span>Run 3-Way Match Inspection</span>
              </Button>

              {canCreateInvoice && selectedInvoice.stareFactura !== "Platita" && (
                <div className="grid grid-cols-2 gap-2 pt-1">
                  <Button
                    size="sm"
                    variant="outline"
                    className="gap-1.5"
                    disabled={updateInvoiceMutation.isPending}
                    onClick={() => {
                      const nextDate = window.prompt(
                        "Update Invoice Due Date (YYYY-MM-DD):",
                        selectedInvoice.dataScadenta || new Date().toISOString().split("T")[0]
                      );
                      if (nextDate && /^\d{4}-\d{2}-\d{2}$/.test(nextDate.trim())) {
                        updateInvoiceMutation.mutate({
                          id: selectedInvoice.id,
                          dataScadenta: nextDate.trim(),
                        });
                      } else if (nextDate !== null) {
                        pushToast({
                          variant: "error",
                          title: "Invalid Date Format",
                          description: "Use YYYY-MM-DD format (e.g. 2026-12-31).",
                        });
                      }
                    }}
                  >
                    <Pencil className="h-3.5 w-3.5" strokeWidth={1.5} />
                    <span>Edit Due Date</span>
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    className="gap-1.5 text-rose-600 dark:text-rose-400 border-rose-200 dark:border-rose-900/60 hover:bg-rose-50 dark:hover:bg-rose-950/30"
                    disabled={deleteInvoiceMutation.isPending}
                    onClick={() => {
                      if (
                        window.confirm(
                          `Delete unpaid invoice ${selectedInvoice.serieSiNumar}? This action cannot be undone.`
                        )
                      ) {
                        deleteInvoiceMutation.mutate(selectedInvoice.id);
                      }
                    }}
                  >
                    <Trash2 className="h-3.5 w-3.5" strokeWidth={1.5} />
                    <span>{deleteInvoiceMutation.isPending ? "Deleting..." : "Delete"}</span>
                  </Button>
                </div>
              )}
            </div>
          </div>
        )}
      </SlideOverDrawer>

      {/* Register Invoice Drawer */}
      <SlideOverDrawer
        open={drawerOpen}
        onOpenChange={handleOpenChange}
        title="Register Supplier Invoice"
        description="P2P Step 7 • Enter fiscal header and line item prior to 3-way match"
      >
        {errorProblem && (
          <Alert variant="destructive" title="Invoice Validation Error" className="mb-3">
            {errorProblem.detail || errorProblem.error || "Verify invoice fields."}
          </Alert>
        )}

        <form
          onSubmit={handleSubmit((data) => createMutation.mutate(data))}
          className="space-y-3 text-xs"
        >
          <div className="grid grid-cols-12 gap-2.5">
            <div className="col-span-4">
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-600 dark:text-zinc-400 mb-1">
                Series
              </label>
              <Input {...register("serie")} className="font-mono" error={errors.serie?.message} />
            </div>
            <div className="col-span-8">
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-600 dark:text-zinc-400 mb-1">
                Invoice Number
              </label>
              <Input {...register("numar")} className="font-mono" error={errors.numar?.message} />
            </div>
          </div>

          <div className="grid grid-cols-12 gap-2.5">
            <div className="col-span-6">
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-600 dark:text-zinc-400 mb-1">
                Issue Date
              </label>
              <Input type="date" {...register("dataEmitere")} error={errors.dataEmitere?.message} />
            </div>
            <div className="col-span-6">
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-600 dark:text-zinc-400 mb-1">
                Due Date
              </label>
              <Input
                type="date"
                {...register("dataScadenta")}
                error={errors.dataScadenta?.message}
              />
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-600 dark:text-zinc-400 mb-1">
              Linked Purchase Order
            </label>
            <select
              {...register("comandaId")}
              className="flex h-8 w-full rounded-[4px] border border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#111113] text-slate-900 dark:text-zinc-100 px-2.5 py-1 text-xs"
            >
              {comenzi.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.numarComanda} - {formatCurrency(c.valoareTotalaEstimata, c.moneda || "RON")} (
                  {c.stareComanda})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-600 dark:text-zinc-400 mb-1">
              Billing Vendor
            </label>
            <select
              {...register("furnizorId")}
              className="flex h-8 w-full rounded-[4px] border border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#111113] text-slate-900 dark:text-zinc-100 px-2.5 py-1 text-xs"
            >
              {furnizori.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.denumire} ({f.cui})
                </option>
              ))}
            </select>
          </div>

          <div className="border-t border-slate-200 dark:border-zinc-800 pt-3 space-y-2.5">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-zinc-400 block">
              Invoiced Line Item
            </span>
            <div className="grid grid-cols-12 gap-2.5">
              <div className="col-span-8">
                <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-600 dark:text-zinc-400 mb-1">
                  Material SKU
                </label>
                <Input
                  {...register("materialCod")}
                  className="font-mono"
                  error={errors.materialCod?.message}
                />
              </div>
              <div className="col-span-4">
                <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-600 dark:text-zinc-400 mb-1">
                  CCY
                </label>
                <select
                  {...register("moneda")}
                  className="flex h-8 w-full rounded-[4px] border border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#111113] text-slate-900 dark:text-zinc-100 px-2 py-1 text-xs font-mono"
                >
                  {supportedCurrencies.slice(0, 8).map((code) => (
                    <option key={code} value={code}>
                      {code}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-12 gap-2.5">
              <div className="col-span-4">
                <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-600 dark:text-zinc-400 mb-1">
                  Qty
                </label>
                <Input
                  type="number"
                  step="any"
                  className="text-right"
                  {...register("cantitate", { valueAsNumber: true })}
                  error={errors.cantitate?.message}
                />
              </div>
              <div className="col-span-3">
                <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-600 dark:text-zinc-400 mb-1">
                  UoM
                </label>
                <Input
                  {...register("unitate")}
                  className="font-mono"
                  error={errors.unitate?.message}
                />
              </div>
              <div className="col-span-5">
                <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-600 dark:text-zinc-400 mb-1">
                  Unit Price
                </label>
                <Input
                  type="number"
                  step="any"
                  className="text-right"
                  {...register("pretUnitar", { valueAsNumber: true })}
                  error={errors.pretUnitar?.message}
                />
              </div>
            </div>
          </div>

          <div className="pt-3 border-t border-slate-200 dark:border-zinc-800 flex justify-end gap-2">
            <Button type="button" variant="outline" size="sm" onClick={() => setDrawerOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" size="sm" disabled={createMutation.isPending}>
              {createMutation.isPending ? "Saving..." : "Submit Invoice"}
            </Button>
          </div>
        </form>
      </SlideOverDrawer>
    </div>
  );
}
