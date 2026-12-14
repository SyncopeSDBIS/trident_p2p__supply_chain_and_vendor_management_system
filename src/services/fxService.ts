import { apiClient } from "./apiClient";

export type ReportingCurrency = "RON" | "EUR" | "USD" | "GBP" | "CHF";

export const DEFAULT_CURRENCIES: ReportingCurrency[] = ["RON", "EUR", "USD", "GBP", "CHF"];

export interface FxRatesSnapshot {
  baseCurrency: string;
  asOfDate: string;
  source: string;
  ratesToBase: Record<string, number>;
  live: boolean;
  stale: boolean;
  fetchedAt?: string;
  supportedCurrencies?: string[];
}

export interface FxConversionResponse {
  amount: number;
  fromCurrency: string;
  toCurrency: string;
  convertedAmount: number;
  rate: number;
  asOfDate: string;
  source: string;
  live: boolean;
}

export const fxService = {
  async getRates(base: string = "RON"): Promise<FxRatesSnapshot> {
    const res = await apiClient.get<FxRatesSnapshot>("/v1/fx/rates", {
      params: { base },
    });
    return res.data;
  },

  async refreshRates(base: string = "RON"): Promise<FxRatesSnapshot> {
    const res = await apiClient.post<FxRatesSnapshot>("/v1/fx/refresh", null, {
      params: { base },
    });
    return res.data;
  },

  async convert(
    amount: number,
    from: string,
    to: string,
    date?: string
  ): Promise<FxConversionResponse> {
    const res = await apiClient.get<FxConversionResponse>("/v1/fx/convert", {
      params: { amount, from, to, ...(date ? { date } : {}) },
    });
    return res.data;
  },
};

/**
 * Strictly converts a monetary amount to the snapshot's baseCurrency.
 * Returns null if the snapshot is unavailable or does not contain a rate for fromCurrency,
 * preventing silent addition of unconverted multi-currency amounts.
 */
export function tryConvertToBaseCurrency(
  amount: number | null | undefined,
  fromCurrency: string | null | undefined,
  snapshot?: FxRatesSnapshot | null
): number | null {
  const numeric = Number(amount) || 0;
  if (numeric === 0) return 0;
  if (!snapshot) return null;
  const code = (fromCurrency || snapshot.baseCurrency).trim().toUpperCase();
  if (code === snapshot.baseCurrency.toUpperCase()) {
    return Math.round(numeric * 100) / 100;
  }
  const rate = snapshot.ratesToBase?.[code];
  if (!rate || rate <= 0) return null;
  return Math.round(numeric * rate * 100) / 100;
}

/**
 * Converts a monetary amount between any two currencies present in the snapshot.
 */
export function convertBetweenCurrencies(
  amount: number | null | undefined,
  fromCurrency: string | null | undefined,
  toCurrency: string,
  snapshot?: FxRatesSnapshot | null
): number | null {
  const numeric = Number(amount) || 0;
  if (numeric === 0) return 0;
  const from = (fromCurrency || toCurrency).trim().toUpperCase();
  const to = toCurrency.trim().toUpperCase();
  if (from === to) return Math.round(numeric * 100) / 100;
  if (!snapshot?.ratesToBase) return null;

  const fromToBase = from === snapshot.baseCurrency.toUpperCase() ? 1 : snapshot.ratesToBase[from];
  const toToBase = to === snapshot.baseCurrency.toUpperCase() ? 1 : snapshot.ratesToBase[to];
  if (!fromToBase || fromToBase <= 0 || !toToBase || toToBase <= 0) return null;

  return Math.round(((numeric * fromToBase) / toToBase) * 100) / 100;
}

/**
 * Backward-compatible helper returning a number (falls back to 0 only when amount is 0).
 */
export function convertToBaseCurrency(
  amount: number | null | undefined,
  fromCurrency: string | null | undefined,
  snapshot?: FxRatesSnapshot | null
): number {
  const converted = tryConvertToBaseCurrency(amount, fromCurrency, snapshot);
  if (converted !== null) return converted;
  return Number(amount) || 0;
}
