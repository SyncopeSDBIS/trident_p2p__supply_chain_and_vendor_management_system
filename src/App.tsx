import React, { useEffect } from "react";
import { QueryClientProvider } from "@tanstack/react-query";
import { RouterProvider } from "react-router-dom";
import { router } from "./routes/AppRouter";
import { queryClient } from "@/lib/queryClient";
import { ErrorBoundary } from "@/components/ui/error-boundary";
import { TabProvider } from "@/context/TabContext";
import { BreadcrumbProvider } from "@/context/BreadcrumbContext";
import { CurrencyProvider } from "@/context/CurrencyContext";
import { useUiStore } from "@/store/useUiStore";

export default function App() {
  const theme = useUiStore((s) => s.theme);

  useEffect(() => {
    document.documentElement.classList.toggle("dark", theme === "dark");
  }, [theme]);

  return (
    <ErrorBoundary fallbackTitle="ERP Application Runtime Error">
      <QueryClientProvider client={queryClient}>
        <TabProvider>
          <CurrencyProvider>
            <BreadcrumbProvider>
              <RouterProvider router={router} />
            </BreadcrumbProvider>
          </CurrencyProvider>
        </TabProvider>
      </QueryClientProvider>
    </ErrorBoundary>
  );
}
