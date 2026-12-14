import React, { useEffect, useRef } from "react";
import { Outlet, useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { TopBar } from "./TopBar";
import { SidebarRail } from "./SidebarRail";
import { TopMegaMenu } from "./TopMegaMenu";
import { useUiStore } from "@/store/useUiStore";
import { authService } from "@/services/authService";
import { comandaService } from "@/services/comandaService";
import { facturaService } from "@/services/facturaService";
import { furnizorService } from "@/services/furnizorService";
import { queryClient } from "@/lib/queryClient";
import { canAccessModule } from "@/lib/rbac";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { TridentToastViewport } from "@/components/ui/trident-toast";
import { useTabManager } from "@/hooks/useTabManager";
import { useBreadcrumbContext } from "@/context/BreadcrumbContext";
import { formatCurrency } from "@/lib/utils";

export function AppShell() {
  const navigate = useNavigate();
  const {
    commandPaletteOpen,
    setCommandPaletteOpen,
    navLayout,
    toggleNavLayout,
    theme,
    toggleTheme,
    tableDensity,
    setTableDensity,
  } = useUiStore();
  const { isTabVisible, setBadgeCount } = useTabManager();
  const { pins } = useBreadcrumbContext();
  const wasHiddenRef = useRef(false);
  const currentRole = authService.getCurrentRole();

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() === "k" && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        setCommandPaletteOpen(!commandPaletteOpen);
      }
    };
    document.addEventListener("keydown", down);
    return () => document.removeEventListener("keydown", down);
  }, [commandPaletteOpen, setCommandPaletteOpen]);

  const runCommand = (action: () => void) => {
    setCommandPaletteOpen(false);
    action();
  };

  const canOrders = canAccessModule(currentRole, "procurement_orders");
  const canCreateOrder = canAccessModule(currentRole, "procurement_create");
  const canNir = canAccessModule(currentRole, "finance_nir");
  const canFinance = canAccessModule(currentRole, "finance_invoices");
  const canSuppliers = canAccessModule(currentRole, "quality_suppliers");
  const canInspections = canAccessModule(currentRole, "quality_inspections");
  const canNcr = canAccessModule(currentRole, "quality_ncr");
  const canDataRest = canAccessModule(currentRole, "system_datarest");

  // Pending orders count for dynamic route title & canvas favicon badge (pauses polling when tab hidden)
  const { data: headerOrders = [] } = useQuery({
    queryKey: ["comenzi-header-badge"],
    queryFn: () => comandaService.getComenzi(),
    staleTime: 30000,
    refetchInterval: isTabVisible ? 60000 : false,
    enabled: canOrders,
  });

  const pendingOrdersCount = headerOrders.filter(
    (c) => c.stareComanda === "Solicitat" || (c as { stare?: string }).stare === "Solicitat"
  ).length;

  useEffect(() => {
    setBadgeCount(canOrders ? pendingOrdersCount : 0);
  }, [pendingOrdersCount, canOrders, setBadgeCount]);

  // Visibility API: immediately refresh active data when returning to tab
  useEffect(() => {
    if (!isTabVisible) {
      wasHiddenRef.current = true;
    } else if (wasHiddenRef.current) {
      wasHiddenRef.current = false;
      void queryClient.invalidateQueries({ queryKey: ["comenzi-header-badge"] });
      void queryClient.invalidateQueries({ queryKey: ["comenzi"] });
      void queryClient.invalidateQueries({ queryKey: ["ordinePlata"] });
    }
  }, [isTabVisible]);

  // Lazy-fetch real entities when Command Palette is open for instant click-to-inspect
  const { data: comenzi = [] } = useQuery({
    queryKey: ["cmdk-comenzi"],
    queryFn: () => comandaService.getComenzi({ size: 25 }),
    enabled: commandPaletteOpen && canOrders,
    staleTime: 60000,
  });

  const { data: facturi = [] } = useQuery({
    queryKey: ["cmdk-facturi"],
    queryFn: () => facturaService.getFacturi(),
    enabled: commandPaletteOpen && canFinance,
    staleTime: 60000,
  });

  const { data: furnizori = [] } = useQuery({
    queryKey: ["cmdk-furnizori"],
    queryFn: () => furnizorService.getFurnizori(),
    enabled: commandPaletteOpen && canSuppliers,
    staleTime: 60000,
  });

  return (
    <div
      className={
        navLayout === "megamenu"
          ? "min-h-screen flex flex-col bg-[#F8FAFC] dark:bg-[#09090B] text-slate-900 dark:text-zinc-100 font-sans"
          : "min-h-screen flex bg-[#F8FAFC] dark:bg-[#09090B] text-slate-900 dark:text-zinc-100 font-sans"
      }
    >
      {navLayout === "sidebar" ? <SidebarRail /> : <TopMegaMenu />}

      <div className="flex-1 flex flex-col min-w-0">
        {navLayout === "sidebar" && <TopBar />}

        <main className="flex-1 w-full p-3 sm:p-4">
          <React.Suspense
            fallback={
              <div className="space-y-3">
                <Skeleton className="h-7 w-64" />
                <div className="grid grid-cols-4 gap-3">
                  <Skeleton className="h-14 w-full" />
                  <Skeleton className="h-14 w-full" />
                  <Skeleton className="h-14 w-full" />
                  <Skeleton className="h-14 w-full" />
                </div>
                <Skeleton className="h-64 w-full" />
              </div>
            }
          >
            <Outlet />
          </React.Suspense>
        </main>
      </div>

      {/* Global Command Palette (Cmd+K / Ctrl+K) */}
      <Dialog open={commandPaletteOpen} onOpenChange={setCommandPaletteOpen}>
        <DialogContent className="p-0 overflow-hidden max-w-lg border-slate-200 dark:border-zinc-800 rounded-[4px]">
          <Command className="border-none">
            <CommandInput placeholder="Search orders, invoices, suppliers, modules, or actions..." />
            <CommandList className="max-h-96 p-1">
              <CommandEmpty className="text-xs text-slate-500 dark:text-zinc-400 py-6 text-center">
                No matching command, route, or record.
              </CommandEmpty>

              {pins.length > 0 && (
                <CommandGroup heading="Pinned Quick Access">
                  {pins.map((pin) => (
                    <CommandItem
                      key={pin.id}
                      value={`Pinned ${pin.label} ${pin.path}`}
                      onSelect={() => runCommand(() => navigate(`${pin.path}${pin.search || ""}`))}
                      className="justify-between gap-2"
                    >
                      <span className="font-medium truncate">★ {pin.label}</span>
                      <span className="text-[10.5px] font-mono text-slate-400 dark:text-zinc-500 truncate max-w-[180px]">
                        {pin.path}
                      </span>
                    </CommandItem>
                  ))}
                </CommandGroup>
              )}

              <CommandGroup heading="Workspace">
                <CommandItem
                  value="Operational Command Center Home"
                  onSelect={() => runCommand(() => navigate("/"))}
                  className="font-medium"
                >
                  Operational Command Center (Home)
                </CommandItem>
                <CommandItem
                  value="Executive P2P Dashboard Analytics"
                  onSelect={() => runCommand(() => navigate("/dashboard"))}
                >
                  Executive P2P Dashboard
                </CommandItem>
              </CommandGroup>

              {(canOrders || canNir) && (
                <CommandGroup heading="Procurement">
                  {canOrders && (
                    <CommandItem
                      value="Purchase Orders Register PO Comenzi"
                      onSelect={() => runCommand(() => navigate("/procurement/orders"))}
                    >
                      Purchase Orders Register (PO)
                    </CommandItem>
                  )}
                  {canCreateOrder && (
                    <CommandItem
                      value="Create Purchase Order New PO"
                      onSelect={() => runCommand(() => navigate("/procurement/orders/new"))}
                      className="font-semibold text-[#002B5B] dark:text-sky-300"
                    >
                      + Create Purchase Order
                    </CommandItem>
                  )}
                  {canNir && (
                    <CommandItem
                      value="Goods Receipt Notes NIR Warehouse"
                      onSelect={() => runCommand(() => navigate("/finance/nir"))}
                    >
                      Goods Receipt Notes (NIR)
                    </CommandItem>
                  )}
                </CommandGroup>
              )}

              {canFinance && (
                <CommandGroup heading="Finance & Treasury">
                  <CommandItem
                    value="Invoices Payable Register Facturi"
                    onSelect={() => runCommand(() => navigate("/finance/invoices"))}
                  >
                    Invoices Payable Register
                  </CommandItem>
                  <CommandItem
                    value="3-Way Matching Reconciliation"
                    onSelect={() => runCommand(() => navigate("/finance/reconciliation-3way"))}
                    className="font-semibold text-[#002B5B] dark:text-sky-300"
                  >
                    3-Way Matching Reconciliation
                  </CommandItem>
                  <CommandItem
                    value="Payment Orders Treasury Stripe Checkout"
                    onSelect={() => runCommand(() => navigate("/finance/payment-orders"))}
                  >
                    Payment Orders &amp; Stripe Treasury
                  </CommandItem>
                </CommandGroup>
              )}

              {(canSuppliers || canInspections || canNcr) && (
                <CommandGroup heading="Quality & Suppliers">
                  {canSuppliers && (
                    <CommandItem
                      value="Suppliers Approved Vendor List AVL Furnizori"
                      onSelect={() => runCommand(() => navigate("/quality/suppliers"))}
                    >
                      Suppliers &amp; AVL Directory
                    </CommandItem>
                  )}
                  {canInspections && (
                    <CommandItem
                      value="Quality Inspections AQL ISO"
                      onSelect={() => runCommand(() => navigate("/quality/inspections"))}
                    >
                      AQL Quality Inspections
                    </CommandItem>
                  )}
                  {canNcr && (
                    <CommandItem
                      value="Non-Conformance Reports NCR 8D CAPA"
                      onSelect={() => runCommand(() => navigate("/quality/ncr"))}
                    >
                      Non-Conformance Reports (NCR-8D)
                    </CommandItem>
                  )}
                </CommandGroup>
              )}

              <CommandGroup heading="System & DMS">
                <CommandItem
                  value="Document Management Archive DMS"
                  onSelect={() => runCommand(() => navigate("/system/documents"))}
                >
                  Document Management Archive (DMS)
                </CommandItem>
                {canDataRest && (
                  <CommandItem
                    value="Spring Data REST HATEOAS Explorer HAL"
                    onSelect={() => runCommand(() => navigate("/system/data-rest"))}
                    className="font-mono"
                  >
                    Spring Data REST HATEOAS Explorer (HAL)
                  </CommandItem>
                )}
              </CommandGroup>

              {/* Live Records: Purchase Orders */}
              {canOrders && comenzi.length > 0 && (
                <CommandGroup heading="Recent Purchase Orders">
                  {comenzi.slice(0, 8).map((po) => (
                    <CommandItem
                      key={po.id}
                      value={`Order ${po.numarComanda} ${po.stareComanda} ${po.id}`}
                      onSelect={() => runCommand(() => navigate(`/procurement/orders/${po.id}`))}
                      className="justify-between gap-2"
                    >
                      <span className="font-mono font-semibold">{po.numarComanda}</span>
                      <span className="text-[11px] text-slate-500 dark:text-zinc-400 font-mono">
                        {po.stareComanda} ·{" "}
                        {formatCurrency(Number(po.valoareTotalaEstimata) || 0, po.moneda || "RON")}
                      </span>
                    </CommandItem>
                  ))}
                </CommandGroup>
              )}

              {/* Live Records: Invoices */}
              {canFinance && facturi.length > 0 && (
                <CommandGroup heading="Recent Invoices">
                  {facturi.slice(0, 6).map((inv) => (
                    <CommandItem
                      key={inv.id}
                      value={`Invoice ${inv.serieSiNumar} ${inv.stareFactura} ${inv.id}`}
                      onSelect={() => runCommand(() => navigate("/finance/invoices"))}
                      className="justify-between gap-2"
                    >
                      <span className="font-mono font-semibold">{inv.serieSiNumar}</span>
                      <span className="text-[11px] text-slate-500 dark:text-zinc-400 font-mono">
                        {inv.stareFactura} ·{" "}
                        {formatCurrency(Number(inv.valoareTotala) || 0, inv.moneda || "RON")}
                      </span>
                    </CommandItem>
                  ))}
                </CommandGroup>
              )}

              {/* Live Records: Suppliers */}
              {canSuppliers && furnizori.length > 0 && (
                <CommandGroup heading="Suppliers">
                  {furnizori.slice(0, 6).map((sup) => (
                    <CommandItem
                      key={sup.id}
                      value={`Supplier ${sup.denumire} ${sup.codFiscal} ${sup.stare}`}
                      onSelect={() => runCommand(() => navigate("/quality/suppliers"))}
                      className="justify-between gap-2"
                    >
                      <span className="font-medium truncate">{sup.denumire}</span>
                      <span className="text-[11px] text-slate-500 dark:text-zinc-400 font-mono shrink-0">
                        {sup.codFiscal} · {sup.stare}
                      </span>
                    </CommandItem>
                  ))}
                </CommandGroup>
              )}

              {/* Quick Workspace Preferences */}
              <CommandGroup heading="Preferences & Session">
                <CommandItem
                  value="Switch Navigation Layout Sidebar Mega Menu"
                  onSelect={() => runCommand(() => toggleNavLayout())}
                >
                  Switch Navigation: {navLayout === "sidebar" ? "Mega-Menu Topbar" : "Sidebar Rail"}
                </CommandItem>
                <CommandItem
                  value="Toggle Theme Dark Light Mode"
                  onSelect={() => runCommand(() => toggleTheme())}
                >
                  Switch Theme: {theme === "dark" ? "Light Mode" : "Dark Mode"}
                </CommandItem>
                <CommandItem
                  value="Toggle Table Grid Density Compact Normal"
                  onSelect={() =>
                    runCommand(() =>
                      setTableDensity(tableDensity === "compact" ? "normal" : "compact")
                    )
                  }
                >
                  Toggle Grid Density: {tableDensity === "compact" ? "Standard" : "Dense"}
                </CommandItem>
                <CommandItem
                  value="Sign Out Logout"
                  onSelect={() =>
                    runCommand(() => {
                      queryClient.clear();
                      authService.logout();
                      navigate("/login");
                    })
                  }
                  className="text-rose-600 dark:text-rose-400"
                >
                  Sign Out
                </CommandItem>
              </CommandGroup>
            </CommandList>
          </Command>
        </DialogContent>
      </Dialog>

      <TridentToastViewport />
    </div>
  );
}
