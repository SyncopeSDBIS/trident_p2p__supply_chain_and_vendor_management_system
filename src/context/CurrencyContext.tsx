import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  DEFAULT_CURRENCIES,
  FxRatesSnapshot,
  ReportingCurrency,
  convertBetweenCurrencies,
  fxService,
  tryConvertToBaseCurrency,
} from "@/services/fxService";
import { authService } from "@/services/authService";

const STORAGE_KEY = "trident_reporting_currency";

function readInitialCurrency(): ReportingCurrency {
  try {
    const saved = localStorage.getItem(STORAGE_KEY)?.trim().toUpperCase();
    if (saved && DEFAULT_CURRENCIES.includes(saved as ReportingCurrency)) {
      return saved as ReportingCurrency;
    }
  } catch {
    // Ignore storage access errors in restricted environments
  }
  return "RON";
}

interface CurrencyContextValue {
  reportingCurrency: ReportingCurrency;
  setReportingCurrency: (next: ReportingCurrency) => void;
  fxSnapshot: FxRatesSnapshot | null;
  isLoadingFx: boolean;
  isRefreshingFx: boolean;
  refreshFx: () => Promise<FxRatesSnapshot | null>;
  supportedCurrencies: string[];
  selectableReportingCurrencies: ReportingCurrency[];
  convertToReporting: (
    amount: number | null | undefined,
    fromCurrency?: string | null
  ) => number | null;
  convertBetween: (
    amount: number | null | undefined,
    fromCurrency: string | null | undefined,
    toCurrency: string
  ) => number | null;
}

const CurrencyContext = createContext<CurrencyContextValue | undefined>(undefined);

export function CurrencyProvider({ children }: { children: React.ReactNode }) {
  const queryClient = useQueryClient();
  const [reportingCurrency, setReportingCurrencyState] =
    useState<ReportingCurrency>(readInitialCurrency);
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(() =>
    authService.isAuthenticated()
  );

  useEffect(() => {
    const syncAuth = () => setIsAuthenticated(authService.isAuthenticated());
    window.addEventListener("trident:auth-changed", syncAuth);
    window.addEventListener("storage", syncAuth);
    return () => {
      window.removeEventListener("trident:auth-changed", syncAuth);
      window.removeEventListener("storage", syncAuth);
    };
  }, []);

  const { data: fxSnapshot = null, isLoading: isLoadingFx } = useQuery({
    queryKey: ["fx-rates", reportingCurrency],
    queryFn: () => fxService.getRates(reportingCurrency),
    enabled: isAuthenticated,
    staleTime: 10 * 60 * 1000,
    refetchOnWindowFocus: false,
    retry: 1,
  });

  const refreshMutation = useMutation({
    mutationFn: () => fxService.refreshRates(reportingCurrency),
    onSuccess: (fresh) => {
      queryClient.setQueryData(["fx-rates", reportingCurrency], fresh);
      queryClient.invalidateQueries({ queryKey: ["fx-rates"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard-summary"] });
    },
  });

  const setReportingCurrency = useCallback((next: ReportingCurrency) => {
    setReportingCurrencyState(next);
    try {
      localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // Ignore storage write errors
    }
  }, []);

  const refreshFx = useCallback(async (): Promise<FxRatesSnapshot | null> => {
    try {
      return await refreshMutation.mutateAsync();
    } catch {
      return null;
    }
  }, [refreshMutation]);

  const supportedCurrencies = useMemo(() => {
    if (fxSnapshot?.supportedCurrencies && fxSnapshot.supportedCurrencies.length > 0) {
      return fxSnapshot.supportedCurrencies;
    }
    return [...DEFAULT_CURRENCIES];
  }, [fxSnapshot]);

  const selectableReportingCurrencies = useMemo(() => {
    return DEFAULT_CURRENCIES.filter((c) => supportedCurrencies.includes(c));
  }, [supportedCurrencies]);

  const convertToReporting = useCallback(
    (amount: number | null | undefined, fromCurrency?: string | null) =>
      tryConvertToBaseCurrency(amount, fromCurrency, fxSnapshot),
    [fxSnapshot]
  );

  const convertBetween = useCallback(
    (
      amount: number | null | undefined,
      fromCurrency: string | null | undefined,
      toCurrency: string
    ) => convertBetweenCurrencies(amount, fromCurrency, toCurrency, fxSnapshot),
    [fxSnapshot]
  );

  const value = useMemo<CurrencyContextValue>(
    () => ({
      reportingCurrency,
      setReportingCurrency,
      fxSnapshot,
      isLoadingFx,
      isRefreshingFx: refreshMutation.isPending,
      refreshFx,
      supportedCurrencies,
      selectableReportingCurrencies,
      convertToReporting,
      convertBetween,
    }),
    [
      reportingCurrency,
      setReportingCurrency,
      fxSnapshot,
      isLoadingFx,
      refreshMutation.isPending,
      refreshFx,
      supportedCurrencies,
      selectableReportingCurrencies,
      convertToReporting,
      convertBetween,
    ]
  );

  return <CurrencyContext.Provider value={value}>{children}</CurrencyContext.Provider>;
}

export function useCurrency(): CurrencyContextValue {
  const ctx = useContext(CurrencyContext);
  if (!ctx) {
    throw new Error("useCurrency must be used within a CurrencyProvider");
  }
  return ctx;
}
