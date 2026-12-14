import { apiClient } from "./apiClient";

export interface StripeConfigStatus {
  secretKeyConfigured: boolean;
  secretKeyMode: "test" | "live" | "mock" | "missing" | "invalid" | string;
  webhookSecretConfigured: boolean;
  simulationMode: boolean;
  defaultCurrency: string;
  webhookPath: string;
}

export interface CreatePaymentIntentResponse {
  clientSecret: string;
  paymentIntentId: string;
  amountMinorUnits: number;
  amount: number;
  currency: string;
  ordinPlataId: string;
  facturaId: string;
  status: string;
}

export interface PaymentStatusResponse {
  paymentIntentId: string;
  stripeStatus: string;
  ordinPlataId: string | null;
  ordinStatus: string;
  amountMinorUnits: number;
  currency: string;
  syncedToDatabase: boolean;
  lastPaymentError: string | null;
}

export const STRIPE_TEST_CARDS = [
  {
    label: "Success (Visa)",
    number: "4242 4242 4242 4242",
    raw: "4242424242424242",
    note: "Immediate payment_intent.succeeded",
    tone: "success" as const,
  },
  {
    label: "3D Secure (SCA)",
    number: "4000 0027 6000 3184",
    raw: "4000002760003184",
    note: "Triggers requires_action / 3DS challenge",
    tone: "info" as const,
  },
  {
    label: "Card Declined",
    number: "4000 0000 0000 0002",
    raw: "4000000000000002",
    note: "Generic card_declined error",
    tone: "error" as const,
  },
  {
    label: "Insufficient Funds",
    number: "4000 0000 0000 9995",
    raw: "4000000000009995",
    note: "Declined: insufficient_funds",
    tone: "error" as const,
  },
] as const;

export function getPublishableKeyInfo() {
  const key = (import.meta.env.VITE_STRIPE_PUBLISHABLE_KEY || "").trim();
  const mode = !key
    ? "missing"
    : key.startsWith("pk_test_")
      ? "test"
      : key.startsWith("pk_live_")
        ? "live"
        : "invalid";
  return {
    key,
    mode,
    isConfigured: mode === "test" || mode === "live",
  };
}

export const stripePaymentService = {
  async getConfigStatus(): Promise<StripeConfigStatus> {
    const res = await apiClient.get<StripeConfigStatus>("/v1/payments/config");
    return res.data;
  },

  async createPaymentIntent(ordinPlataId: string): Promise<CreatePaymentIntentResponse> {
    const res = await apiClient.post<CreatePaymentIntentResponse>("/v1/payments/create-intent", {
      ordinPlataId,
    });
    return res.data;
  },

  async syncPaymentStatus(paymentIntentId: string): Promise<PaymentStatusResponse> {
    const res = await apiClient.get<PaymentStatusResponse>(
      `/v1/payments/status/${encodeURIComponent(paymentIntentId)}`
    );
    return res.data;
  },
};
