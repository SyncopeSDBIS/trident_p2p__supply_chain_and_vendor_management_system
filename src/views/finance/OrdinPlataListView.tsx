import React, { useEffect, useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { ordinPlataService } from "@/services/ordinPlataService";
import { facturaService } from "@/services/facturaService";
import { useCurrency } from "@/context/CurrencyContext";
import {
  getPublishableKeyInfo,
  STRIPE_TEST_CARDS,
  stripePaymentService,
} from "@/services/stripePaymentService";
import { MODULE_ROLES } from "@/lib/rbac";
import { OrdinPlataListItemDTO } from "@/models/factura.models";
import { DataTable } from "@/components/domain/DataTable";
import { StatusBadge } from "@/components/domain/StatusBadge";
import { StripeCheckoutDialog } from "@/components/domain/StripeCheckoutDialog";
import { Button } from "@/components/ui/button";
import { SlideOverDrawer } from "@/components/ui/slide-over-drawer";
import { Alert } from "@/components/ui/alert";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { useUiStore } from "@/store/useUiStore";
import { useSetBreadcrumbMeta } from "@/context/BreadcrumbContext";
import { formatCurrency, formatDate, formatDisplayId } from "@/lib/utils";
import { ColumnDef } from "@tanstack/react-table";
import {
  CheckCircle2,
  Copy,
  CreditCard,
  ExternalLink,
  Plus,
  RefreshCw,
  Send,
  ShieldCheck,
  X,
} from "lucide-react";
import { ProblemDetail } from "@/models/problem-detail.models";

export function OrdinPlataListView() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const pushToast = useUiStore((s) => s.pushToast);
  const [searchParams, setSearchParams] = useSearchParams();

  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [errorProblem, setErrorProblem] = useState<ProblemDetail | null>(null);

  const [transmitModalOpen, setTransmitModalOpen] = useState(false);
  const [selectedOrdin, setSelectedOrdin] = useState<OrdinPlataListItemDTO | null>(null);
  const [ibanInput, setIbanInput] = useState("");
  const [ibanError, setIbanError] = useState<string | null>(null);

  const [stripeModalOpen, setStripeModalOpen] = useState(false);
  const [stripeOrdin, setStripeOrdin] = useState<OrdinPlataListItemDTO | null>(null);
  const [inspectedOrdin, setInspectedOrdin] = useState<OrdinPlataListItemDTO | null>(null);
  const [createPoOpen, setCreatePoOpen] = useState(false);
  const [newFacturaId, setNewFacturaId] = useState("");
  const [newAmount, setNewAmount] = useState("");
  const [newCurrency, setNewCurrency] = useState("RON");
  const [syncingPiId, setSyncingPiId] = useState<string | null>(null);

  const pkInfo = getPublishableKeyInfo();

  const {
    data: ordine = [],
    isLoading,
    error: queryError,
  } = useQuery({
    queryKey: ["ordinePlata"],
    queryFn: () => ordinPlataService.getOrdinePlata(),
  });

  const { data: stripeConfig } = useQuery({
    queryKey: ["stripe-config-status"],
    queryFn: () => stripePaymentService.getConfigStatus(),
    staleTime: 60000,
    retry: false,
  });

  const { data: facturi = [] } = useQuery({
    queryKey: ["facturi"],
    queryFn: () => facturaService.getFacturi(),
    enabled: !!inspectedOrdin || createPoOpen,
    staleTime: 60000,
  });

  const createOrdinMutation = useMutation({
    mutationFn: () =>
      ordinPlataService.creeazaOrdinPlata(newFacturaId, {
        suma: Number(newAmount),
        moneda: newCurrency,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["ordinePlata"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard-summary"] });
      setCreatePoOpen(false);
      setNewFacturaId("");
      setNewAmount("");
      pushToast({
        variant: "success",
        title: "Payment Order Created",
        description: "New payment order issued in Creat status.",
      });
    },
    onError: (err: any) => {
      pushToast({
        variant: "error",
        title: "Creation Rejected",
        description:
          err?.detail ||
          err?.error ||
          "Invoice must be reconciled/approved before creating a payment order.",
      });
    },
  });

  const approveOrdinMutation = useMutation({
    mutationFn: (id: string) => ordinPlataService.aproba(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["ordinePlata"] });
      setInspectedOrdin(null);
      pushToast({
        variant: "success",
        title: "Payment Order Approved",
        description: "Ready for Stripe or IBAN disbursement.",
      });
    },
    onError: (err: any) => {
      pushToast({
        variant: "error",
        title: "Approval Rejected",
        description:
          err?.detail || err?.error || "Four-Eyes Principle or state constraint violated.",
      });
    },
  });

  const {
    reportingCurrency,
    fxSnapshot: fxRates,
    supportedCurrencies,
    convertToReporting,
  } = useCurrency();

  const orderIdParam = searchParams.get("orderId");
  const statusParam = searchParams.get("status");
  const actionParam = searchParams.get("action");

  const filteredOrdine = useMemo(() => {
    let list = ordine;
    if (orderIdParam) {
      list = list.filter((o) => o.id === orderIdParam);
    }
    if (statusParam) {
      list = list.filter((o) => String(o.stareOrdin) === statusParam);
    }
    return list;
  }, [ordine, orderIdParam, statusParam]);

  const clearUrlFilters = () => {
    const next = new URLSearchParams(searchParams);
    next.delete("orderId");
    next.delete("status");
    next.delete("action");
    setSearchParams(next, { replace: true });
  };

  // Deep-link auto-open Stripe Checkout when arriving from Dashboard Action Queue (?orderId=...&action=pay)
  useEffect(() => {
    if (!orderIdParam || actionParam !== "pay" || ordine.length === 0) return;
    const target = ordine.find((o) => o.id === orderIdParam);
    if (!target) return;

    const status = String(target.stareOrdin);
    const isPayable =
      status === "Aprobat" ||
      status === "Creat" ||
      status === "Generat" ||
      status === "RespinsDeBanca" ||
      status === "TransmisLaBanca" ||
      status === "Transmis";

    if (isPayable) {
      setStripeOrdin(target);
      setStripeModalOpen(true);
    }

    const next = new URLSearchParams(searchParams);
    next.delete("action");
    setSearchParams(next, { replace: true });
  }, [orderIdParam, actionParam, ordine, searchParams, setSearchParams]);

  // Fallback sync when returning from 3D Secure redirect (?pi=pi_... or ?payment_intent=pi_...)
  useEffect(() => {
    const returnedPi = searchParams.get("payment_intent") || searchParams.get("pi");
    if (!returnedPi || !returnedPi.startsWith("pi_")) return;

    stripePaymentService
      .syncPaymentStatus(returnedPi)
      .then((res) => {
        pushToast({
          variant: res.stripeStatus === "succeeded" ? "success" : "info",
          title: `Stripe Status: ${res.stripeStatus}`,
          description: `Order status in DB: ${res.ordinStatus}`,
        });
        queryClient.invalidateQueries({ queryKey: ["ordinePlata"] });
        queryClient.invalidateQueries({ queryKey: ["facturi"] });
      })
      .catch(() => {
        // user can retry via Sync Status button
      })
      .finally(() => {
        const next = new URLSearchParams(searchParams);
        next.delete("pi");
        next.delete("payment_intent");
        next.delete("payment_intent_client_secret");
        next.delete("redirect_status");
        setSearchParams(next, { replace: true });
      });
  }, [searchParams, setSearchParams, pushToast, queryClient]);

  const transmitMutation = useMutation({
    mutationFn: ({ id, iban }: { id: string; iban: string }) =>
      ordinPlataService.transmite(id, iban),
    onSuccess: () => {
      setErrorProblem(null);
      setSuccessMsg("Payment order transmitted to banking settlement gateway.");
      setTransmitModalOpen(false);
      setSelectedOrdin(null);
      queryClient.invalidateQueries({ queryKey: ["ordinePlata"] });
    },
    onError: (err: ProblemDetail) => {
      setSuccessMsg(null);
      setErrorProblem(err);
    },
  });

  const cancelOrdinMutation = useMutation({
    mutationFn: ({ id, motiv }: { id: string; motiv?: string }) =>
      ordinPlataService.anuleaza(id, motiv),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["ordinePlata"] });
      setInspectedOrdin(null);
      pushToast({
        variant: "info",
        title: "Payment Order Cancelled",
        description: "Order moved to Anulat. You may issue a new payment order if balance remains.",
      });
    },
    onError: (err: ProblemDetail) => {
      setErrorProblem(err);
    },
  });

  const handleOpenTransmitModal = (ordin: OrdinPlataListItemDTO) => {
    setSelectedOrdin(ordin);
    setIbanError(null);
    setTransmitModalOpen(true);
  };

  const handleConfirmTransmit = () => {
    const cleaned = ibanInput.trim().replace(/\s+/g, "").toUpperCase();
    if (cleaned.length < 15) {
      setIbanError("IBAN must be at least 15 characters.");
      return;
    }
    if (selectedOrdin) {
      transmitMutation.mutate({ id: selectedOrdin.id, iban: cleaned });
    }
  };

  const handleOpenStripeCheckout = (ordin: OrdinPlataListItemDTO) => {
    setStripeOrdin(ordin);
    setStripeModalOpen(true);
  };

  const handleSyncStripeStatus = async (paymentIntentId: string) => {
    setSyncingPiId(paymentIntentId);
    try {
      const res = await stripePaymentService.syncPaymentStatus(paymentIntentId);
      pushToast({
        variant: res.stripeStatus === "succeeded" ? "success" : "info",
        title: `Stripe Sync: ${res.stripeStatus}`,
        description: res.syncedToDatabase
          ? `Database updated to ${res.ordinStatus}.`
          : `Order status: ${res.ordinStatus}`,
      });
      queryClient.invalidateQueries({ queryKey: ["ordinePlata"] });
      queryClient.invalidateQueries({ queryKey: ["facturi"] });
    } catch (err) {
      const problem = err as ProblemDetail;
      pushToast({
        variant: "error",
        title: "Stripe Sync Failed",
        description: problem?.detail || "Unable to verify PaymentIntent status.",
      });
    } finally {
      setSyncingPiId(null);
    }
  };

  const handleCopyCard = async (raw: string, label: string) => {
    try {
      await navigator.clipboard.writeText(raw);
      pushToast({
        variant: "info",
        title: `Copied ${label}`,
        description: `${raw} · Expiry: any future date (e.g. 12/28) · CVC: 424`,
      });
    } catch {
      // clipboard blocked
    }
  };

  const isTestModeActive = pkInfo.mode === "test" && stripeConfig?.secretKeyMode === "test";

  useSetBreadcrumbMeta(
    {
      statusBadge: isTestModeActive
        ? {
            label: `Stripe Test Mode • ${ordine.length} orders`,
            variant: "success",
            title: "Stripe Sandbox Gateway Active",
            category: "Treasury & Payments",
            description: `Connected to Stripe Test Mode (pk_test / sk_test verified). Currently tracking ${ordine.length} payment orders without charging real bank accounts.`,
            actionHint:
              "Drafted orders require Four-Eyes approval before triggering Stripe Checkout or bank settlement.",
          }
        : {
            label: `${ordine.length} orders`,
            variant: "neutral",
            title: "Treasury Payment Orders",
            category: "Treasury & Payments",
            description: `Displaying ${ordine.length} payment orders registered against supplier invoices.`,
            actionHint:
              "Verify Stripe gateway keys in the Test Mode panel below to enable online sandbox settlement.",
          },
    },
    [isTestModeActive, ordine.length]
  );

  const columns: ColumnDef<OrdinPlataListItemDTO>[] = [
    {
      accessorKey: "id",
      header: "Payment Order ID",
      cell: ({ row }) => (
        <span
          className="font-mono text-[12px] font-semibold text-slate-900 dark:text-zinc-100"
          title={row.original.id}
        >
          {formatDisplayId(row.original.id, { prefix: "OP-" })}
        </span>
      ),
    },
    {
      accessorKey: "suma",
      header: () => <div className="text-right">Disbursement Amount</div>,
      cell: ({ row }) => (
        <div className="text-right font-semibold text-slate-900 dark:text-zinc-100 tabular-nums">
          {formatCurrency(row.original.suma, row.original.moneda || "RON")}
        </div>
      ),
    },
    {
      accessorKey: "dataAprobare",
      header: "Approval Timestamp",
      cell: ({ row }) => (
        <span className="tabular-nums text-slate-600 dark:text-zinc-400">
          {row.original.dataAprobare ? formatDate(row.original.dataAprobare) : "—"}
        </span>
      ),
    },
    {
      accessorKey: "referintaBancara",
      header: "Stripe / Bank Reference",
      cell: ({ row }) => (
        <span
          className="font-mono text-[11.5px] text-slate-600 dark:text-zinc-400"
          title={row.original.referintaBancara || undefined}
        >
          {row.original.referintaBancara ? formatDisplayId(row.original.referintaBancara) : "—"}
        </span>
      ),
    },
    {
      accessorKey: "stareOrdin",
      header: "Status",
      cell: ({ row }) => <StatusBadge status={row.original.stareOrdin} />,
    },
    {
      id: "actions",
      header: () => <div className="text-right">Actions</div>,
      cell: ({ row }) => {
        const ord = row.original;
        const status = String(ord.stareOrdin);
        const isPendingGateway = status === "TransmisLaBanca" || status === "Transmis";
        const hasRealPi =
          !!ord.referintaBancara &&
          ord.referintaBancara.startsWith("pi_") &&
          !ord.referintaBancara.startsWith("pi_sandbox_");
        const canPayStripe =
          status === "Aprobat" ||
          status === "Creat" ||
          status === "Generat" ||
          status === "RespinsDeBanca" ||
          (isPendingGateway && hasRealPi);
        const canSync = isPendingGateway && hasRealPi;

        return (
          <div
            className="flex items-center justify-end gap-1.5"
            onClick={(e) => e.stopPropagation()}
          >
            {canPayStripe && (
              <Button
                size="sm"
                variant="default"
                onClick={() => handleOpenStripeCheckout(ord)}
                className="h-6 px-2 text-[11px] gap-1"
              >
                <CreditCard className="h-3 w-3" strokeWidth={1.5} />
                <span>{status === "RespinsDeBanca" ? "Retry Stripe" : "Pay with Stripe"}</span>
              </Button>
            )}
            {canSync && ord.referintaBancara && (
              <Button
                size="sm"
                variant="outline"
                disabled={syncingPiId === ord.referintaBancara}
                onClick={() => void handleSyncStripeStatus(ord.referintaBancara!)}
                className="h-6 px-2 text-[11px] gap-1"
              >
                <RefreshCw
                  className={`h-3 w-3 ${syncingPiId === ord.referintaBancara ? "animate-spin" : ""}`}
                  strokeWidth={1.5}
                />
                <span>Sync</span>
              </Button>
            )}
            {ord.stareOrdin === "Aprobat" && (
              <Button
                size="sm"
                variant="outline"
                disabled={transmitMutation.isPending}
                onClick={() => handleOpenTransmitModal(ord)}
                className="h-6 px-2 text-[11px] gap-1"
              >
                <Send className="h-3 w-3" strokeWidth={1.5} />
                <span>IBAN</span>
              </Button>
            )}
          </div>
        );
      },
    },
  ];

  return (
    <div className="space-y-3">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <h1 className="text-base font-semibold tracking-tight text-slate-900 dark:text-zinc-100">
            Payment Orders &amp; Treasury
          </h1>
          <p className="text-xs text-slate-500 dark:text-zinc-400">
            Approved payment orders generated from 3-way match reconciliation, Stripe checkout, and
            bank settlement
          </p>
        </div>
        <Button size="sm" onClick={() => setCreatePoOpen(true)} className="gap-1.5 shrink-0">
          <Plus className="h-3.5 w-3.5" strokeWidth={1.5} />
          <span>New Payment Order</span>
        </Button>
      </div>

      {/* Stripe Gateway Diagnostics & Official Test Cards Panel */}
      <div className="bg-white dark:bg-[#111113] border border-slate-200 dark:border-zinc-800 rounded-[4px] p-3 space-y-2.5 text-xs">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 dark:border-zinc-800 pb-2">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-[#002B5B] dark:text-[#38BDF8]" strokeWidth={1.5} />
            <span className="font-semibold text-slate-900 dark:text-zinc-100">
              Stripe Payments Gateway
            </span>
            <span
              className={`font-mono text-[10.5px] font-semibold px-2 py-0.5 rounded-[3px] border ${
                isTestModeActive
                  ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/20"
                  : "bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-500/20"
              }`}
            >
              {isTestModeActive ? "● Test Mode Active" : "● Keys Incomplete"}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-3 text-[11px] font-mono text-slate-600 dark:text-zinc-400">
            <span>
              Publishable:{" "}
              <strong
                className={
                  pkInfo.isConfigured
                    ? "text-emerald-700 dark:text-emerald-400"
                    : "text-rose-600 dark:text-rose-400"
                }
              >
                {pkInfo.mode}
              </strong>
            </span>
            <span>
              Secret:{" "}
              <strong
                className={
                  stripeConfig?.secretKeyConfigured
                    ? "text-emerald-700 dark:text-emerald-400"
                    : "text-rose-600 dark:text-rose-400"
                }
              >
                {stripeConfig?.secretKeyMode ?? "checking..."}
              </strong>
            </span>
            <span>
              Webhook:{" "}
              <strong
                className={
                  stripeConfig?.webhookSecretConfigured
                    ? "text-emerald-700 dark:text-emerald-400"
                    : "text-amber-700 dark:text-amber-400"
                }
              >
                {stripeConfig?.webhookSecretConfigured ? "configured" : "local fallback"}
              </strong>
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[10.5px] font-semibold uppercase tracking-wider text-slate-400 dark:text-zinc-500 mr-1">
            Official Test Cards:
          </span>
          {STRIPE_TEST_CARDS.map((card) => (
            <button
              key={card.raw}
              type="button"
              onClick={() => void handleCopyCard(card.raw, card.label)}
              className="inline-flex items-center gap-1.5 px-2 py-1 text-[11px] font-mono rounded-[3px] border border-slate-200 dark:border-zinc-700 bg-[#F8FAFC] dark:bg-[#18181B] text-slate-700 dark:text-zinc-300 hover:bg-[#EFF6FF] hover:text-[#002B5B] dark:hover:bg-[#0A4D96]/30 dark:hover:text-[#38BDF8] transition-colors cursor-pointer"
              title={card.note}
            >
              <span className="font-sans font-medium">{card.label}:</span>
              <span>{card.number}</span>
              <Copy className="h-3 w-3 opacity-60" strokeWidth={1.5} />
            </button>
          ))}
        </div>
      </div>

      {successMsg && (
        <Alert variant="success" title="Disbursement Transmitted">
          {successMsg}
        </Alert>
      )}

      {errorProblem && (
        <Alert variant="destructive" title="Transmission Error">
          {errorProblem.detail || errorProblem.error}
        </Alert>
      )}

      {queryError && (
        <Alert variant="destructive" title="Server Communication Error">
          Unable to load payment orders from backend.
        </Alert>
      )}

      {orderIdParam && (
        <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-[4px] border border-[#002B5B]/20 dark:border-[#38BDF8]/30 bg-[#EFF6FF] dark:bg-[#0A4D96]/15 text-xs">
          <div className="flex items-center gap-2">
            <span className="font-medium text-slate-700 dark:text-zinc-200">Active filter:</span>
            <span
              className="font-mono font-semibold text-[#002B5B] dark:text-[#38BDF8]"
              title={orderIdParam}
            >
              {formatDisplayId(orderIdParam, { prefix: "OP-" })}
            </span>
            <span className="text-slate-500 dark:text-zinc-400">
              ({filteredOrdine.length} of {ordine.length})
            </span>
          </div>
          <Button
            size="sm"
            variant="ghost"
            onClick={clearUrlFilters}
            className="h-6 px-2 text-[11px] gap-1"
          >
            <X className="h-3 w-3" strokeWidth={1.5} />
            <span>Show all</span>
          </Button>
        </div>
      )}

      <DataTable
        columns={columns}
        data={filteredOrdine}
        loading={isLoading}
        onRowClick={(ord) => setInspectedOrdin(ord)}
        externalScopedFilters={
          statusParam
            ? [
                {
                  columnId: "stareOrdin",
                  label: "Status",
                  value: statusParam,
                  onClear: clearUrlFilters,
                },
              ]
            : undefined
        }
        searchPlaceholder="Filter payment orders by ID, amount, Stripe ref, status..."
        emptyTitle="No payment orders found."
        emptyDescription="Authorize reconciled invoices to generate payment orders."
        emptyPrimaryAction={{
          label: "Review Invoices",
          href: "/finance/invoices",
          allowedRoles: [...MODULE_ROLES.finance_invoices],
        }}
      />

      {/* Payment Order Detail Inspector */}
      <SlideOverDrawer
        open={!!inspectedOrdin}
        onOpenChange={(open) => !open && setInspectedOrdin(null)}
        title={
          inspectedOrdin
            ? `Payment Order • ${formatDisplayId(inspectedOrdin.id, { prefix: "OP-" })}`
            : ""
        }
        description={inspectedOrdin ? `UUID: ${inspectedOrdin.id}` : ""}
      >
        {inspectedOrdin &&
          (() => {
            const st = String(inspectedOrdin.stareOrdin);
            const isPending = st === "TransmisLaBanca" || st === "Transmis";
            const hasPi =
              !!inspectedOrdin.referintaBancara &&
              inspectedOrdin.referintaBancara.startsWith("pi_") &&
              !inspectedOrdin.referintaBancara.startsWith("pi_sandbox_");
            const canPay =
              st === "Aprobat" ||
              st === "Creat" ||
              st === "Generat" ||
              st === "RespinsDeBanca" ||
              (isPending && hasPi);

            const linkedInvoice = facturi.find((f) => f.id === inspectedOrdin.facturaId);
            const nativeCurrency = (inspectedOrdin.moneda || "RON").toUpperCase();
            const reportingEquivalent =
              nativeCurrency !== reportingCurrency
                ? convertToReporting(inspectedOrdin.suma, nativeCurrency)
                : null;

            return (
              <div className="space-y-4 text-xs">
                <div className="flex items-center justify-between px-3 py-2 bg-[#F8FAFC] dark:bg-[#18181B] rounded-[4px] border border-slate-200 dark:border-zinc-800">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-zinc-400">
                    Settlement Status
                  </span>
                  <StatusBadge status={inspectedOrdin.stareOrdin} />
                </div>

                <div className="border border-slate-200 dark:border-zinc-800 rounded-[4px] divide-y divide-slate-200 dark:divide-zinc-800">
                  <div className="flex justify-between px-3 py-2">
                    <span className="text-slate-500 dark:text-zinc-400">Disbursement Amount</span>
                    <span className="font-semibold tabular-nums text-slate-900 dark:text-zinc-100">
                      {formatCurrency(inspectedOrdin.suma, nativeCurrency)}
                    </span>
                  </div>
                  {reportingEquivalent !== null && (
                    <div className="flex justify-between px-3 py-2">
                      <span className="text-slate-500 dark:text-zinc-400">
                        FX Equivalent ({reportingCurrency})
                      </span>
                      <span className="font-mono tabular-nums text-slate-700 dark:text-zinc-300">
                        ≈ {formatCurrency(reportingEquivalent, reportingCurrency)}
                        {fxRates && (
                          <span className="ml-1.5 text-[10px] text-slate-400 dark:text-zinc-500">
                            ({fxRates.source})
                          </span>
                        )}
                      </span>
                    </div>
                  )}
                  {inspectedOrdin.facturaId && (
                    <div className="flex justify-between px-3 py-2">
                      <span className="text-slate-500 dark:text-zinc-400">Linked Invoice</span>
                      <button
                        type="button"
                        onClick={() => {
                          navigate(
                            `/finance/reconciliation-3way?facturaId=${inspectedOrdin.facturaId}`
                          );
                          setInspectedOrdin(null);
                        }}
                        className="inline-flex items-center gap-1 font-mono text-[11.5px] font-semibold text-[#002B5B] dark:text-[#38BDF8] hover:underline cursor-pointer"
                      >
                        <span>
                          {linkedInvoice
                            ? linkedInvoice.serieSiNumar
                            : formatDisplayId(inspectedOrdin.facturaId)}
                        </span>
                        <ExternalLink className="h-3 w-3" strokeWidth={1.5} />
                      </button>
                    </div>
                  )}
                  {linkedInvoice && (
                    <div className="flex justify-between px-3 py-2">
                      <span className="text-slate-500 dark:text-zinc-400">
                        Invoice Due / Status
                      </span>
                      <span className="flex items-center gap-1.5 tabular-nums">
                        <span>{formatDate(linkedInvoice.dataScadenta)}</span>
                        <StatusBadge status={linkedInvoice.stareFactura} />
                      </span>
                    </div>
                  )}
                  <div className="flex justify-between px-3 py-2">
                    <span className="text-slate-500 dark:text-zinc-400">Approval Timestamp</span>
                    <span className="tabular-nums text-slate-700 dark:text-zinc-300">
                      {inspectedOrdin.dataAprobare ? formatDate(inspectedOrdin.dataAprobare) : "—"}
                    </span>
                  </div>
                  <div className="flex justify-between gap-3 px-3 py-2">
                    <span className="text-slate-500 dark:text-zinc-400 shrink-0">
                      Stripe / Bank Ref
                    </span>
                    <span className="font-mono text-[11px] text-slate-700 dark:text-zinc-300 break-all text-right">
                      {inspectedOrdin.referintaBancara || "—"}
                    </span>
                  </div>
                </div>

                <div className="space-y-2">
                  {(st === "Creat" || st === "InAprobare") && (
                    <Button
                      size="sm"
                      variant="outline"
                      className="w-full gap-1.5"
                      disabled={approveOrdinMutation.isPending}
                      onClick={() => approveOrdinMutation.mutate(inspectedOrdin.id)}
                    >
                      <CheckCircle2
                        className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400"
                        strokeWidth={1.5}
                      />
                      <span>Approve Payment Order (Four-Eyes)</span>
                    </Button>
                  )}
                  {(st === "Creat" ||
                    st === "InAprobare" ||
                    st === "Aprobat" ||
                    st === "RespinsDeBanca") && (
                    <Button
                      size="sm"
                      variant="outline"
                      className="w-full gap-1.5 text-rose-700 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30"
                      disabled={cancelOrdinMutation.isPending}
                      onClick={() => {
                        const motiv = window.prompt(
                          "Cancel this payment order? Enter reason:",
                          "Cancelled by treasury before settlement"
                        );
                        if (motiv !== null) {
                          cancelOrdinMutation.mutate({
                            id: inspectedOrdin.id,
                            motiv: motiv.trim() || undefined,
                          });
                        }
                      }}
                    >
                      <X className="h-3.5 w-3.5" strokeWidth={1.5} />
                      <span>Cancel Payment Order</span>
                    </Button>
                  )}
                  {canPay && (
                    <Button
                      size="sm"
                      className="w-full gap-1.5"
                      onClick={() => {
                        const target = inspectedOrdin;
                        setInspectedOrdin(null);
                        handleOpenStripeCheckout(target);
                      }}
                    >
                      <CreditCard className="h-3.5 w-3.5" strokeWidth={1.5} />
                      <span>
                        {st === "RespinsDeBanca" ? "Retry Payment with Stripe" : "Pay with Stripe"}
                      </span>
                    </Button>
                  )}
                  {isPending && hasPi && inspectedOrdin.referintaBancara && (
                    <Button
                      size="sm"
                      variant="outline"
                      className="w-full gap-1.5"
                      disabled={syncingPiId === inspectedOrdin.referintaBancara}
                      onClick={() => void handleSyncStripeStatus(inspectedOrdin.referintaBancara!)}
                    >
                      <RefreshCw className="h-3.5 w-3.5" strokeWidth={1.5} />
                      <span>Sync Stripe PaymentIntent Status</span>
                    </Button>
                  )}
                </div>
              </div>
            );
          })()}
      </SlideOverDrawer>

      {/* Create Payment Order Drawer */}
      <SlideOverDrawer
        open={createPoOpen}
        onOpenChange={setCreatePoOpen}
        title="Issue New Payment Order"
        description="Create a treasury disbursement order for an approved / reconciled invoice"
      >
        <div className="space-y-3 text-xs">
          <div className="space-y-1">
            <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-600 dark:text-zinc-400">
              Invoice *
            </label>
            <select
              value={newFacturaId}
              onChange={(e) => {
                const id = e.target.value;
                setNewFacturaId(id);
                const inv = facturi.find((f) => f.id === id);
                if (inv) {
                  setNewAmount(String(inv.restDePlata ?? inv.valoareTotala ?? ""));
                  setNewCurrency(inv.moneda || "RON");
                }
              }}
              className="flex h-8 w-full rounded-[4px] border border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#111113] text-slate-900 dark:text-zinc-100 px-2.5 text-xs font-mono"
            >
              <option value="">Select Invoice...</option>
              {facturi
                .filter(
                  (f) =>
                    String(f.stareFactura) !== "Platita" && String(f.stareFactura) !== "Anulata"
                )
                .map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.serieSiNumar} — {formatCurrency(f.restDePlata, f.moneda || "RON")} (
                    {f.stareFactura})
                  </option>
                ))}
            </select>
          </div>
          <div className="grid grid-cols-3 gap-2">
            <div className="col-span-2 space-y-1">
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-600 dark:text-zinc-400">
                Disbursement Amount *
              </label>
              <Input
                type="number"
                min="0.01"
                step="0.01"
                value={newAmount}
                onChange={(e) => setNewAmount(e.target.value)}
                placeholder="0.00"
              />
            </div>
            <div className="space-y-1">
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-600 dark:text-zinc-400">
                Currency
              </label>
              <select
                value={newCurrency}
                onChange={(e) => setNewCurrency(e.target.value)}
                className="flex h-8 w-full rounded-[4px] border border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#111113] text-slate-900 dark:text-zinc-100 px-2 text-xs font-mono"
              >
                {supportedCurrencies.slice(0, 8).map((code) => (
                  <option key={code} value={code}>
                    {code}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <Button
            size="sm"
            className="w-full mt-2"
            disabled={createOrdinMutation.isPending || !newFacturaId || Number(newAmount) <= 0}
            onClick={() => createOrdinMutation.mutate()}
          >
            {createOrdinMutation.isPending ? "Creating..." : "Issue Payment Order"}
          </Button>
        </div>
      </SlideOverDrawer>

      {/* Interactive Stripe Payment Element Checkout */}
      <StripeCheckoutDialog
        open={stripeModalOpen}
        ordin={stripeOrdin}
        onOpenChange={setStripeModalOpen}
        onPaymentCompleted={() => {
          queryClient.invalidateQueries({ queryKey: ["ordinePlata"] });
          queryClient.invalidateQueries({ queryKey: ["facturi"] });
          queryClient.invalidateQueries({ queryKey: ["dashboard-summary"] });
        }}
      />

      {/* Classic IBAN Bank Transmission Dialog */}
      <Dialog open={transmitModalOpen} onOpenChange={setTransmitModalOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Transmit Payment Order to Bank</DialogTitle>
          </DialogHeader>

          {selectedOrdin && (
            <div className="space-y-3 py-1 text-xs">
              <div className="p-2.5 bg-[#F8FAFC] dark:bg-[#18181B] border border-slate-200 dark:border-zinc-800 rounded-[4px] space-y-1">
                <div className="flex justify-between">
                  <span className="text-slate-500 dark:text-zinc-400">Payment Order</span>
                  <span
                    className="font-mono font-semibold text-slate-900 dark:text-zinc-100"
                    title={selectedOrdin.id}
                  >
                    {formatDisplayId(selectedOrdin.id, { prefix: "OP-" })}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500 dark:text-zinc-400">Amount</span>
                  <span className="tabular-nums font-semibold text-slate-900 dark:text-zinc-100">
                    {formatCurrency(selectedOrdin.suma, selectedOrdin.moneda || "RON")}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500 dark:text-zinc-400">Status</span>
                  <StatusBadge status={selectedOrdin.stareOrdin} />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-600 dark:text-zinc-400 mb-1">
                  Beneficiary IBAN *
                </label>
                <Input
                  value={ibanInput}
                  onChange={(e) => {
                    setIbanInput(e.target.value);
                    setIbanError(null);
                  }}
                  placeholder="Enter beneficiary IBAN"
                  className="font-mono text-xs uppercase"
                />
                {ibanError && (
                  <p className="text-[11px] text-rose-600 dark:text-rose-400 mt-1">{ibanError}</p>
                )}
              </div>
            </div>
          )}

          <DialogFooter>
            <Button variant="outline" size="sm" onClick={() => setTransmitModalOpen(false)}>
              Cancel
            </Button>
            <Button
              size="sm"
              disabled={transmitMutation.isPending}
              onClick={handleConfirmTransmit}
              className="gap-1.5"
            >
              <Send className="h-3.5 w-3.5" strokeWidth={1.5} />
              <span>{transmitMutation.isPending ? "Transmitting..." : "Confirm & Transmit"}</span>
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
