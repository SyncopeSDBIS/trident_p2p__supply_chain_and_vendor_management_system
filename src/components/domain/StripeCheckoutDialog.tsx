import React, { useEffect, useMemo, useState } from "react";
import { loadStripe, Stripe } from "@stripe/stripe-js";
import { Elements, PaymentElement, useElements, useStripe } from "@stripe/react-stripe-js";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Alert } from "@/components/ui/alert";
import { Skeleton } from "@/components/ui/skeleton";
import { StatusBadge } from "@/components/domain/StatusBadge";
import { BrandLogo } from "@/components/brand/BrandLogo";
import { OrdinPlataListItemDTO } from "@/models/factura.models";
import {
  CreatePaymentIntentResponse,
  getPublishableKeyInfo,
  STRIPE_TEST_CARDS,
  stripePaymentService,
} from "@/services/stripePaymentService";
import { useUiStore } from "@/store/useUiStore";
import { useTabManager } from "@/hooks/useTabManager";
import { formatCurrency, formatDisplayId } from "@/lib/utils";
import { CheckCircle2, Copy, CreditCard, Lock, RefreshCw } from "lucide-react";

type CheckoutStage = "idle" | "processing" | "requires_action" | "succeeded" | "failed";

let stripePromiseCache: Promise<Stripe | null> | null = null;
let cachedPublishableKey = "";

function getStripePromise(publishableKey: string): Promise<Stripe | null> | null {
  if (!publishableKey) return null;
  if (!stripePromiseCache || cachedPublishableKey !== publishableKey) {
    cachedPublishableKey = publishableKey;
    stripePromiseCache = loadStripe(publishableKey);
  }
  return stripePromiseCache;
}

interface InnerPaymentFormProps {
  intent: CreatePaymentIntentResponse;
  onSuccess: () => void;
  onClose: () => void;
}

function StripePaymentForm({ intent, onSuccess, onClose }: InnerPaymentFormProps) {
  const stripe = useStripe();
  const elements = useElements();
  const pushToast = useUiStore((s) => s.pushToast);
  const { setFaviconState, broadcastEvent } = useTabManager();

  const [stage, setStage] = useState<CheckoutStage>("idle");
  const [elementReady, setElementReady] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [syncMessage, setSyncMessage] = useState<string | null>(null);

  const syncOrderWithBackend = async (piId: string) => {
    try {
      const statusRes = await stripePaymentService.syncPaymentStatus(piId);
      setSyncMessage(
        statusRes.syncedToDatabase
          ? `Order synced to ${statusRes.ordinStatus} in database.`
          : `Order status: ${statusRes.ordinStatus} (Stripe: ${statusRes.stripeStatus}).`
      );
      pushToast({
        variant: "success",
        title: "Stripe Payment Succeeded",
        description: `${piId} · Status: ${statusRes.ordinStatus}`,
      });
    } catch {
      setSyncMessage("Payment succeeded in Stripe. Waiting for webhook or manual Sync Status.");
    }
    onSuccess();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!stripe || !elements) return;

    setStage("processing");
    setFaviconState("processing");
    setErrorMessage(null);

    const { error, paymentIntent } = await stripe.confirmPayment({
      elements,
      redirect: "if_required",
      confirmParams: {
        return_url: `${window.location.origin}/finance/payment-orders?pi=${encodeURIComponent(intent.paymentIntentId)}`,
      },
    });

    if (error) {
      setStage("failed");
      setFaviconState("error");
      setErrorMessage(error.message || "Payment confirmation failed.");
      pushToast({
        variant: "error",
        title: "Stripe Payment Declined",
        description: error.message || "Verify card details and retry.",
      });
      return;
    }

    if (!paymentIntent) {
      setStage("failed");
      setFaviconState("error");
      setErrorMessage("No PaymentIntent returned by Stripe.");
      return;
    }

    if (paymentIntent.status === "succeeded") {
      setStage("succeeded");
      setFaviconState("success");
      broadcastEvent("PAYMENT_SUCCEEDED", {
        paymentIntentId: paymentIntent.id,
        ordinPlataId: intent.ordinPlataId,
      });
      await syncOrderWithBackend(paymentIntent.id);
      return;
    }

    if (paymentIntent.status === "requires_action") {
      setStage("requires_action");
      setErrorMessage("Additional 3D Secure authentication is required by the card issuer.");
      return;
    }

    if (paymentIntent.status === "processing") {
      setStage("processing");
      setSyncMessage("Payment is processing asynchronously in Stripe.");
      onSuccess();
      return;
    }

    setStage("failed");
    setErrorMessage(`Unexpected PaymentIntent status: ${paymentIntent.status}`);
  };

  if (stage === "succeeded") {
    return (
      <div className="space-y-4">
        <div className="p-3.5 rounded-[4px] bg-emerald-500/10 border border-emerald-500/20 flex items-start gap-3 text-xs">
          <CheckCircle2
            className="h-4 w-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5"
            strokeWidth={1.5}
          />
          <div className="space-y-1 min-w-0">
            <div className="font-semibold text-emerald-800 dark:text-emerald-300">
              Payment Confirmed ({formatCurrency(intent.amount, intent.currency.toUpperCase())})
            </div>
            <div className="font-mono text-[11px] text-emerald-700/90 dark:text-emerald-400/90 break-all">
              {intent.paymentIntentId}
            </div>
            {syncMessage && (
              <div className="text-[11px] text-slate-600 dark:text-zinc-300 pt-0.5">
                {syncMessage}
              </div>
            )}
          </div>
        </div>
        <div className="flex justify-end pt-3 border-t border-slate-200 dark:border-zinc-800">
          <Button size="sm" onClick={onClose}>
            Done
          </Button>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
      <div className="relative rounded-[4px] border border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#09090B] p-3.5">
        {!elementReady && (
          <div className="space-y-2.5 mb-2">
            <Skeleton className="h-9 w-full" />
            <div className="grid grid-cols-2 gap-2.5">
              <Skeleton className="h-9 w-full" />
              <Skeleton className="h-9 w-full" />
            </div>
          </div>
        )}
        <PaymentElement
          onReady={() => setElementReady(true)}
          options={{
            layout: { type: "tabs", defaultCollapsed: false },
            wallets: { applePay: "never", googlePay: "never" },
          }}
        />
        {stage === "processing" && (
          <div className="absolute inset-0 z-10 flex items-center justify-center rounded-[4px] bg-white/90 dark:bg-[#09090B]/90 backdrop-blur-[1px]">
            <BrandLogo
              variant="payment"
              subtitle="STRIPE SETTLEMENT"
              statusLabel="Authorizing payment..."
            />
          </div>
        )}
      </div>

      {errorMessage && (
        <Alert
          variant={stage === "requires_action" ? "warning" : "destructive"}
          title={stage === "requires_action" ? "3D Secure Required" : "Payment Error"}
        >
          {errorMessage}
        </Alert>
      )}

      <div className="flex items-center justify-between gap-2 pt-3 border-t border-slate-200 dark:border-zinc-800">
        <span className="text-[11px] text-slate-400 dark:text-zinc-500 flex items-center gap-1">
          <Lock className="h-3 w-3 shrink-0" strokeWidth={1.5} />
          <span>Secured by Stripe</span>
        </span>
        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onClose}
            disabled={stage === "processing"}
          >
            Cancel
          </Button>
          <Button
            type="submit"
            size="sm"
            disabled={!stripe || !elements || !elementReady || stage === "processing"}
            className="gap-1.5"
          >
            {stage === "processing" ? (
              <RefreshCw className="h-3.5 w-3.5 animate-spin" strokeWidth={1.5} />
            ) : (
              <Lock className="h-3.5 w-3.5" strokeWidth={1.5} />
            )}
            <span>
              {stage === "processing"
                ? "Processing..."
                : `Pay ${formatCurrency(intent.amount, intent.currency.toUpperCase())}`}
            </span>
          </Button>
        </div>
      </div>
    </form>
  );
}

export interface StripeCheckoutDialogProps {
  open: boolean;
  ordin: OrdinPlataListItemDTO | null;
  onOpenChange: (open: boolean) => void;
  onPaymentCompleted: () => void;
}

export function StripeCheckoutDialog({
  open,
  ordin,
  onOpenChange,
  onPaymentCompleted,
}: StripeCheckoutDialogProps) {
  const pushToast = useUiStore((s) => s.pushToast);
  const theme = useUiStore((s) => s.theme);
  const { setOverrideTitle } = useTabManager();
  const pkInfo = getPublishableKeyInfo();

  useEffect(() => {
    if (open && ordin) {
      setOverrideTitle(`Payment Order #${formatDisplayId(ordin.id, { prefix: "OP-" })}`);
    } else {
      setOverrideTitle(null);
    }
    return () => setOverrideTitle(null);
  }, [open, ordin, setOverrideTitle]);
  const stripePromise = useMemo(() => getStripePromise(pkInfo.key), [pkInfo.key]);

  const [loadingIntent, setLoadingIntent] = useState(false);
  const [intent, setIntent] = useState<CreatePaymentIntentResponse | null>(null);
  const [initError, setInitError] = useState<string | null>(null);

  useEffect(() => {
    if (!open || !ordin) {
      setIntent(null);
      setInitError(null);
      return;
    }

    if (!pkInfo.isConfigured) {
      setInitError(
        "VITE_STRIPE_PUBLISHABLE_KEY is not configured (expected pk_test_... in .env.development.local)."
      );
      return;
    }

    let cancelled = false;
    setLoadingIntent(true);
    setInitError(null);

    stripePaymentService
      .createPaymentIntent(ordin.id)
      .then((res) => {
        if (!cancelled) setIntent(res);
      })
      .catch((err: { detail?: string; message?: string }) => {
        if (!cancelled) {
          setInitError(
            err?.detail || err?.message || "Failed to initialize Stripe PaymentIntent on backend."
          );
        }
      })
      .finally(() => {
        if (!cancelled) setLoadingIntent(false);
      });

    return () => {
      cancelled = true;
    };
  }, [open, ordin, pkInfo.isConfigured]);

  const copyCard = async (raw: string, label: string) => {
    try {
      await navigator.clipboard.writeText(raw);
      pushToast({
        variant: "info",
        title: `Copied ${label}`,
        description: `${raw} · Expiry: 12/28 · CVC: 424`,
      });
    } catch {
      // clipboard unavailable
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="w-[calc(100vw-2rem)] max-w-xl max-h-[88vh] flex flex-col p-0 gap-0 overflow-hidden">
        {/* Pinned Header */}
        <DialogHeader className="px-5 py-3.5 pr-11 border-b border-slate-200 dark:border-zinc-800 shrink-0">
          <DialogTitle className="flex items-center gap-2 text-sm">
            <CreditCard
              className="h-4 w-4 text-[#002B5B] dark:text-[#38BDF8] shrink-0"
              strokeWidth={1.5}
            />
            <span>Stripe Settlement Checkout</span>
            {pkInfo.mode === "test" && (
              <span className="ml-auto font-mono text-[10px] font-semibold px-1.5 py-0.5 rounded-[3px] bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border border-emerald-500/20">
                TEST MODE
              </span>
            )}
          </DialogTitle>
        </DialogHeader>

        {/* Scrollable Body (prevents any vertical overflow or overlap) */}
        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4 min-h-0 text-xs">
          {ordin && (
            <>
              {/* Order Summary Card */}
              <div className="p-3 bg-[#F8FAFC] dark:bg-[#18181B] border border-slate-200 dark:border-zinc-800 rounded-[4px] flex flex-wrap items-center justify-between gap-3">
                <div className="space-y-0.5 min-w-0">
                  <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 dark:text-zinc-500">
                    Payment Order
                  </div>
                  <div
                    className="font-mono text-xs font-semibold text-slate-900 dark:text-zinc-100"
                    title={ordin.id}
                  >
                    {formatDisplayId(ordin.id, { prefix: "OP-" })}
                  </div>
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  <StatusBadge status={ordin.stareOrdin} />
                  <div className="text-right">
                    <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 dark:text-zinc-500">
                      Total Due
                    </div>
                    <div className="text-sm font-semibold tabular-nums text-[#002B5B] dark:text-white">
                      {formatCurrency(ordin.suma, ordin.moneda || "EUR")}
                    </div>
                  </div>
                </div>
              </div>

              {/* Quick Copy Test Cards Grid */}
              {pkInfo.mode === "test" && (
                <div className="space-y-1.5">
                  <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 dark:text-zinc-500">
                    Quick-Copy Test Cards (Expiry: 12/28 · CVC: 424)
                  </div>
                  <div className="grid grid-cols-2 gap-1.5">
                    {STRIPE_TEST_CARDS.map((card) => (
                      <button
                        key={card.raw}
                        type="button"
                        onClick={() => void copyCard(card.raw, card.label)}
                        className="flex items-center justify-between gap-1.5 px-2.5 py-1.5 text-[11px] rounded-[4px] border border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#111113] text-slate-700 dark:text-zinc-300 hover:bg-[#EFF6FF] hover:text-[#002B5B] dark:hover:bg-[#0A4D96]/30 dark:hover:text-[#38BDF8] transition-colors cursor-pointer"
                        title={`${card.number} — ${card.note}`}
                      >
                        <span className="font-medium truncate">{card.label}</span>
                        <span className="inline-flex items-center gap-1 font-mono text-[10.5px] opacity-75 shrink-0">
                          <span>••••{card.raw.slice(-4)}</span>
                          <Copy className="h-3 w-3" strokeWidth={1.5} />
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Loading / Error / Stripe Payment Element */}
              {loadingIntent && (
                <div className="py-6 flex items-center justify-center rounded-[4px] border border-slate-200 dark:border-zinc-800 bg-[#F8FAFC] dark:bg-[#09090B]">
                  <BrandLogo
                    variant="payment"
                    subtitle="STRIPE SETTLEMENT"
                    statusLabel="Initializing secure payment session..."
                  />
                </div>
              )}

              {!loadingIntent && initError && (
                <Alert variant="destructive" title="Stripe Checkout Unavailable">
                  {initError}
                </Alert>
              )}

              {!loadingIntent && intent && stripePromise && (
                <Elements
                  stripe={stripePromise}
                  options={{
                    clientSecret: intent.clientSecret,
                    appearance: {
                      theme: theme === "dark" ? "night" : "stripe",
                      variables: {
                        colorPrimary: theme === "dark" ? "#38BDF8" : "#002B5B",
                        colorBackground: theme === "dark" ? "#09090B" : "#FFFFFF",
                        colorText: theme === "dark" ? "#F4F4F5" : "#09111E",
                        colorDanger: "#E11D48",
                        fontFamily: "Inter, -apple-system, BlinkMacSystemFont, sans-serif",
                        fontSizeBase: "13px",
                        spacingUnit: "4px",
                        borderRadius: "4px",
                      },
                    },
                  }}
                >
                  <StripePaymentForm
                    intent={intent}
                    onSuccess={onPaymentCompleted}
                    onClose={() => onOpenChange(false)}
                  />
                </Elements>
              )}
            </>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
