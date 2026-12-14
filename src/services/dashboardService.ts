import { apiClient } from "./apiClient";
import { ReportingCurrency } from "./fxService";

export type DashboardRange = "7d" | "30d" | "12m";

export interface DashboardKpis {
  settledVolume: number;
  settledDeltaPct: number;
  activeOrdersCount: number;
  ordersInRangeCount: number;
  ordersDeltaPct: number;
  paymentSuccessRatePct: number | null;
  settledPaymentsCount: number;
  failedPaymentsCount: number;
  averageOrderValue: number;
  operationalAlertsCount: number;
  pendingApprovalOrders: number;
  openNcrsCount: number;
  overdueInvoicesCount: number;
}

export interface TimeSeriesPoint {
  bucketKey: string;
  label: string;
  ordersCount: number;
  ordersVolume: number;
  settledVolume: number;
}

export interface StatusDistributionItem {
  status: string;
  count: number;
  totalValue: number;
}

export interface ActionQueueItem {
  id: string;
  kind: "ORDER" | "PAYMENT" | "INVOICE" | string;
  reference: string;
  subtitle: string;
  status: string;
  amount: number;
  currency: string;
  href: string;
}

export interface ActivityEventItem {
  id: string;
  timestamp: string;
  action: string;
  summary: string;
}

export interface SystemHealthSnapshot {
  databaseUp: boolean;
  dbLatencyMs: number;
  apiLatencyMs: number;
  stripeMode: string;
  stripeSecretConfigured: boolean;
  stripeWebhookConfigured: boolean;
  totalOrders: number;
  totalPaymentOrders: number;
  totalInvoices: number;
  totalSuppliers: number;
  totalAuditLogs: number;
}

export interface DashboardSummaryResponse {
  range: DashboardRange;
  reportingCurrency: ReportingCurrency;
  fxSource: string;
  fxAsOfDate: string;
  fxLive?: boolean;
  fxStale?: boolean;
  fxFetchedAt?: string;
  supportedCurrencies?: string[];
  fxRates: Record<string, number>;
  fromDate: string;
  toDate: string;
  kpis: DashboardKpis;
  timeSeries: TimeSeriesPoint[];
  statusDistribution: StatusDistributionItem[];
  actionQueue: ActionQueueItem[];
  recentActivity: ActivityEventItem[];
  systemHealth: SystemHealthSnapshot | null;
}

export const dashboardService = {
  async getSummary(
    range: DashboardRange,
    currency: ReportingCurrency = "RON"
  ): Promise<DashboardSummaryResponse> {
    const res = await apiClient.get<DashboardSummaryResponse>("/v1/dashboard/summary", {
      params: { range, currency },
    });
    return res.data;
  },
};
