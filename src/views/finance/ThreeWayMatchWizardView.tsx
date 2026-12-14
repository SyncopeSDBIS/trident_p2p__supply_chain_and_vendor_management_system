import React, { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useSearchParams, useNavigate } from "react-router-dom";
import { facturaService } from "@/services/facturaService";
import { facturaWorkflowService } from "@/services/facturaWorkflowService";
import { comandaService } from "@/services/comandaService";
import { nirService } from "@/services/nirService";
import { furnizorService } from "@/services/furnizorService";
import { authService } from "@/services/authService";
import { canAccessModule, canPerformAction } from "@/lib/rbac";
import { ThreeWayMatchComparisonGrid } from "@/components/domain/ThreeWayMatchComparisonGrid";
import { Button } from "@/components/ui/button";
import { Alert } from "@/components/ui/alert";
import { getStatusLabel, StatusBadge } from "@/components/domain/StatusBadge";
import { CheckCircle2, CreditCard, ArrowLeft } from "lucide-react";
import { ProblemDetail } from "@/models/problem-detail.models";
import { TridentEmptyState } from "@/components/ui/TridentEmptyState";

export function ThreeWayMatchWizardView() {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const currentRole = authService.getCurrentRole();
  const canReadOrders = canAccessModule(currentRole, "procurement_orders");
  const canReadSuppliers = canAccessModule(currentRole, "quality_suppliers");
  const canReconcile = canPerformAction(currentRole, "invoice:reconcile");
  const canApprovePayment = canPerformAction(currentRole, "payment:approve");
  const initialFacturaId = searchParams.get("facturaId") || "";

  const [selectedFacturaId, setSelectedFacturaId] = useState<string>(initialFacturaId);
  const [actionSuccessMsg, setActionSuccessMsg] = useState<string | null>(null);
  const [errorProblem, setErrorProblem] = useState<ProblemDetail | null>(null);

  const { data: facturi = [], isLoading: isLoadingFacturi } = useQuery({
    queryKey: ["facturi"],
    queryFn: () => facturaService.getFacturi(),
  });

  const { data: comenzi = [] } = useQuery({
    queryKey: ["comenzi"],
    queryFn: () => comandaService.getComenzi(),
    enabled: canReadOrders,
  });

  const { data: niruri = [] } = useQuery({
    queryKey: ["niruri"],
    queryFn: () => nirService.getNiruri(),
  });

  const { data: furnizori = [] } = useQuery({
    queryKey: ["furnizori"],
    queryFn: () => furnizorService.getFurnizori(),
    enabled: canReadSuppliers,
  });

  const currentFactura = facturi.find((f) => f.id === selectedFacturaId) || facturi[0];

  const currentComandaItem = comenzi.find((c) => c.id === currentFactura?.comandaId);
  const matchingNirs = niruri.filter(
    (n) => n.comandaId === currentFactura?.comandaId && String(n.stareNIR) !== "Stornat"
  );
  const currentNIR = matchingNirs[0];
  const currentFurnizor = furnizori.find((f) => f.id === currentFactura?.furnizorId);

  const { data: comandaDetalii, isLoading: isLoadingComanda } = useQuery({
    queryKey: ["comanda", currentFactura?.comandaId],
    queryFn: () => comandaService.getComandaById(currentFactura!.comandaId),
    enabled: !!currentFactura?.comandaId && canReadOrders,
  });

  const { data: facturaDetalii, isLoading: isLoadingFactura } = useQuery({
    queryKey: ["facturaDetalii", currentFactura?.id],
    queryFn: () => facturaService.getFacturaById(currentFactura!.id),
    enabled: !!currentFactura?.id,
  });

  const reconcileMutation = useMutation({
    mutationFn: (facturaId: string) => facturaWorkflowService.reconciliere3Way(facturaId),
    onSuccess: (resp) => {
      setErrorProblem(null);
      setActionSuccessMsg(resp.message || "3-Way Match reconciliation completed.");
      queryClient.invalidateQueries({ queryKey: ["facturi"] });
      queryClient.invalidateQueries({ queryKey: ["facturaDetalii", currentFactura?.id] });
    },
    onError: (err: ProblemDetail) => {
      setActionSuccessMsg(null);
      setErrorProblem(err);
    },
  });

  const authorizePaymentMutation = useMutation({
    mutationFn: (facturaId: string) => facturaWorkflowService.autorizeazaPlata(facturaId),
    onSuccess: () => {
      setErrorProblem(null);
      setActionSuccessMsg("Payment authorized. Payment order generated and approved.");
      queryClient.invalidateQueries({ queryKey: ["facturi"] });
      queryClient.invalidateQueries({ queryKey: ["ordinePlata"] });
    },
    onError: (err: ProblemDetail) => {
      setActionSuccessMsg(null);
      setErrorProblem(err);
    },
  });

  const handleSelectInvoice = (id: string) => {
    setSelectedFacturaId(id);
    setSearchParams({ facturaId: id });
    setActionSuccessMsg(null);
    setErrorProblem(null);
  };

  const poAmount = comandaDetalii
    ? comandaDetalii.linii.reduce((sum, l) => sum + Number(l.cantitate) * Number(l.pretUnitar), 0)
    : Number(currentComandaItem?.valoareTotalaEstimata || 0);

  const poCurrency =
    comandaDetalii?.linii[0]?.moneda ||
    currentComandaItem?.moneda ||
    currentFactura?.moneda ||
    "RON";

  const invCurrency =
    facturaDetalii?.linii[0]?.moneda || currentFactura?.moneda || poCurrency;

  const poLines =
    comandaDetalii?.linii.map((l) => ({
      materialCod: l.codMaterial,
      qty: Number(l.cantitate),
      unitPrice: Number(l.pretUnitar),
    })) || [];

  // Aggregate compliant received quantities across all non-Stornat NIRs (mirrors backend ReconciliereService)
  const nirQtyBySku = new Map<string, number>();
  for (const nir of matchingNirs) {
    for (const line of nir.linii || []) {
      nirQtyBySku.set(
        line.codMaterial,
        (nirQtyBySku.get(line.codMaterial) || 0) + Number(line.cantitateReceptionata || 0)
      );
    }
  }
  const nirLines = Array.from(nirQtyBySku.entries()).map(([materialCod, qty]) => {
    const matchPoLine = comandaDetalii?.linii.find((cl) => cl.codMaterial === materialCod);
    return {
      materialCod,
      qty,
      unitPrice: matchPoLine ? Number(matchPoLine.pretUnitar) : 0,
    };
  });

  const nirAmount = nirLines.reduce((sum, l) => sum + l.qty * l.unitPrice, 0);

  const invLines =
    facturaDetalii?.linii.map((l) => ({
      materialCod: l.codMaterial,
      qty: Number(l.cantitate),
      unitPrice: Number(l.pretUnitar),
    })) || [];

  // Compare apples-to-apples ex-VAT line net subtotal (matching backend ReconciliereService line-item verification)
  const invLineSubtotal = invLines.reduce((sum, l) => sum + l.qty * l.unitPrice, 0);
  const invAmount =
    invLines.length > 0
      ? invLineSubtotal
      : Number(facturaDetalii?.valoareFaraTva ?? currentFactura?.valoareTotala ?? 0);
  const invGrossTotal = Number(currentFactura?.valoareTotala || 0);

  const nirNumberLabel =
    matchingNirs.length === 0
      ? "NO-NIR"
      : matchingNirs.length === 1
        ? matchingNirs[0].numarNIR
        : `${matchingNirs[0].numarNIR} (+${matchingNirs.length - 1})`;

  return (
    <div className="space-y-3 max-w-6xl mx-auto">
      <div className="flex items-center gap-2.5">
        <Button
          variant="outline"
          size="sm"
          onClick={() => navigate("/finance/invoices")}
          className="gap-1"
        >
          <ArrowLeft className="h-3.5 w-3.5" strokeWidth={1.5} />
          <span>Invoices</span>
        </Button>
        <div>
          <h1 className="text-base font-semibold tracking-tight text-slate-900 dark:text-zinc-100">
            3-Way Matching Reconciliation Wizard
          </h1>
          <p className="text-xs text-slate-500 dark:text-zinc-400">
            Automated variance verification across Purchase Order (PO), Goods Receipt (NIR), and Invoice
          </p>
        </div>
      </div>

      {actionSuccessMsg && (
        <Alert variant="success" title="Reconciliation Completed">
          {actionSuccessMsg}
        </Alert>
      )}

      {errorProblem && (
        <Alert variant="destructive" title={errorProblem.title || "3-Way Match Error"}>
          {errorProblem.detail ||
            errorProblem.error ||
            "Variance exceeds permitted ±2.0% tolerance."}
        </Alert>
      )}

      {/* Invoice Selector Bar */}
      <div className="bg-white dark:bg-[#111113] border border-slate-200 dark:border-zinc-800 rounded-[4px] px-3 py-2 flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-2">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-zinc-400">
            Target Invoice:
          </span>
          {isLoadingFacturi ? (
            <span className="text-slate-400 dark:text-zinc-500">Loading invoices...</span>
          ) : (
            <select
              value={currentFactura?.id || ""}
              onChange={(e) => handleSelectInvoice(e.target.value)}
              className="h-7 rounded-[4px] border border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#111113] text-slate-900 dark:text-zinc-100 px-2 font-mono text-xs"
            >
              {facturi.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.serieSiNumar} — {f.valoareTotala} {f.moneda} ({getStatusLabel(f.stareFactura)})
                </option>
              ))}
              {facturi.length === 0 && <option value="">No invoices available</option>}
            </select>
          )}
        </div>

        {currentFactura && (
          <div className="flex items-center gap-2">
            <span className="text-[11px] text-slate-500 dark:text-zinc-400">State:</span>
            <StatusBadge status={currentFactura.stareFactura} />
          </div>
        )}
      </div>

      {currentFactura ? (
        <ThreeWayMatchComparisonGrid
          poNumber={currentComandaItem?.numarComanda || comandaDetalii?.numarComanda || "N/A"}
          poAmount={poAmount}
          poCurrency={poCurrency}
          poSupplier={currentFurnizor?.denumire || "Registered Vendor"}
          poLines={poLines}
          nirNumber={nirNumberLabel}
          nirAmount={nirAmount}
          nirDate={currentNIR?.dataReception || "—"}
          nirLines={nirLines}
          invNumber={currentFactura.serieSiNumar}
          invAmount={invAmount}
          invGrossTotal={invGrossTotal}
          invCurrency={invCurrency}
          invDate={currentFactura.dataEmitere}
          invLines={invLines}
          isLoading={isLoadingComanda || isLoadingFactura}
          tolerancePercentage={2.0}
        />
      ) : (
        <TridentEmptyState
          title="No invoices available for reconciliation."
          description="Register a vendor invoice to execute 3-way matching."
          primaryAction={{
            label: "Open Invoices Register",
            href: "/finance/invoices",
          }}
          secondaryAction={{
            label: "View Goods Receipts (NIR)",
            href: "/finance/nir",
          }}
        />
      )}

      {currentFactura && (
        <div className="flex flex-wrap items-center justify-end gap-2 px-3 py-2 bg-white dark:bg-[#111113] border border-slate-200 dark:border-zinc-800 rounded-[4px]">
          {currentFactura.stareFactura === "Inregistrata" && canReconcile && (
            <Button
              size="sm"
              disabled={reconcileMutation.isPending}
              onClick={() => reconcileMutation.mutate(currentFactura.id)}
              className="gap-1.5"
            >
              <CheckCircle2 className="h-3.5 w-3.5" strokeWidth={1.5} />
              <span>
                {reconcileMutation.isPending ? "Reconciling..." : "Execute 3-Way Match"}
              </span>
            </Button>
          )}

          {currentFactura.stareFactura === "Reconciliata" && canApprovePayment && (
            <Button
              size="sm"
              disabled={authorizePaymentMutation.isPending}
              onClick={() => authorizePaymentMutation.mutate(currentFactura.id)}
              className="gap-1.5"
            >
              <CreditCard className="h-3.5 w-3.5" strokeWidth={1.5} />
              <span>
                {authorizePaymentMutation.isPending
                  ? "Authorizing..."
                  : "Authorize Payment Order"}
              </span>
            </Button>
          )}

          {(String(currentFactura.stareFactura) === "BlocataDiscrepante" ||
            String(currentFactura.stareFactura) === "Blocata") && (
            <span className="text-xs text-rose-700 dark:text-rose-400 font-medium">
              Invoice blocked due to PO / NIR / Invoice discrepancy.
            </span>
          )}

          {currentFactura.stareFactura === "Platita" && (
            <span className="text-xs text-emerald-700 dark:text-emerald-400 font-medium">
              Invoice settled via Treasury / Stripe.
            </span>
          )}
        </div>
      )}
    </div>
  );
}
