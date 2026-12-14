import { apiClient } from "./apiClient";

export type ReportingCurrency = "RON" | "EUR" | "USD";

export interface FxRatesSnapshot {
  baseCurrency: string;
  asOfDate: string;
  source: string;
  ratesToBase: Record<string, number>;
}

export const fxService = {
  async getRates(base: ReportingCurrency = "RON"): Promise<FxRatesSnapshot> {
    const res = await apiClient.get<FxRatesSnapshot>("/v1/fx/rates", {
      params: { base },
    });
    return res.data;
  },
};

/**
 * Converts a monetary amount from its native currency to the snapshot's baseCurrency
 * using backend-supplied FX rates (where ratesToBase[CUR] = units of baseCurrency per 1 CUR).
 */
export function convertToBaseCurrency(
  amount: number | null | undefined,
  fromCurrency: string | null | undefined,
  snapshot?: FxRatesSnapshot | null
): number {
  const numeric = Number(amount) || 0;
  if (!snapshot || numeric === 0) return numeric;
  const code = (fromCurrency || snapshot.baseCurrency).trim().toUpperCase();
  if (code === snapshot.baseCurrency.toUpperCase()) return numeric;
  const rate = snapshot.ratesToBase?.[code];
  if (!rate || rate <= 0) return numeric;
  return Math.round(numeric * rate * 100) / 100;
}
