import React from "react";
import { NavLink, useLocation } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import {
  LayoutGrid,
  BarChart3,
  FileText,
  Plus,
  Warehouse,
  Receipt,
  Scale,
  CreditCard,
  Users,
  ShieldCheck,
  AlertTriangle,
  Archive,
  Database,
  PanelLeftClose,
  PanelLeftOpen,
} from "lucide-react";
import { BrandLogo } from "@/components/brand/BrandLogo";
import { useUiStore } from "@/store/useUiStore";
import { authService } from "@/services/authService";
import { comandaService } from "@/services/comandaService";
import { facturaService } from "@/services/facturaService";
import { calitateService } from "@/services/calitateService";
import { canAccessModule, CanonicalRole, hasRole, MODULE_ROLES } from "@/lib/rbac";
import { cn } from "@/lib/utils";

interface NavItemConfig {
  label: string;
  href: string;
  icon: React.ReactNode;
  badgeCount?: number;
  badgeTone?: "amber" | "rose" | "neutral";
  allowedRoles?: readonly CanonicalRole[];
  exact?: boolean;
}

interface NavGroupConfig {
  group: string;
  items: NavItemConfig[];
}

export function SidebarRail() {
  const location = useLocation();
  const { sidebarCollapsed, toggleSidebar, mobileNavOpen, setMobileNavOpen } = useUiStore();
  const currentRole = authService.getCurrentRole();

  const canReadOrders = canAccessModule(currentRole, "procurement_orders");
  const canReadInvoices = canAccessModule(currentRole, "finance_invoices");
  const canReadNcrs = canAccessModule(currentRole, "quality_ncr");

  const { data: comenzi = [] } = useQuery({
    queryKey: ["comenzi-header-badge"],
    queryFn: () => comandaService.getComenzi(),
    staleTime: 30000,
    enabled: canReadOrders,
  });

  const { data: facturiScadente = [] } = useQuery({
    queryKey: ["facturi-scadente-header-badge"],
    queryFn: () => facturaService.getFacturiScadente(),
    staleTime: 30000,
    enabled: canReadInvoices,
  });

  const { data: ncrs = [] } = useQuery({
    queryKey: ["ncrs-header-badge"],
    queryFn: () => calitateService.getNcrs(),
    staleTime: 30000,
    enabled: canReadNcrs,
  });

  const pendingOrdersCount = comenzi.filter(
    (c) => c.stareComanda === "Solicitat" || (c as { stare?: string }).stare === "Solicitat"
  ).length;
  const scadenteCount = facturiScadente.length;
  const openNcrsCount = ncrs.filter(
    (n) => n.stareNcr !== "Inchis" && (n as { stare?: string }).stare !== "INCHIS"
  ).length;

  const navGroups: NavGroupConfig[] = [
    {
      group: "Workspace",
      items: [
        {
          label: "Command Center",
          href: "/",
          icon: <LayoutGrid className="h-3.5 w-3.5 shrink-0" strokeWidth={1.5} />,
          exact: true,
        },
        {
          label: "Executive Ledger",
          href: "/dashboard",
          icon: <BarChart3 className="h-3.5 w-3.5 shrink-0" strokeWidth={1.5} />,
        },
      ],
    },
    {
      group: "Procurement",
      items: [
        {
          label: "Purchase Orders",
          href: "/procurement/orders",
          icon: <FileText className="h-3.5 w-3.5 shrink-0" strokeWidth={1.5} />,
          badgeCount: pendingOrdersCount,
          badgeTone: "amber",
          allowedRoles: MODULE_ROLES.procurement_orders,
          exact: true,
        },
        {
          label: "Create Order",
          href: "/procurement/orders/new",
          icon: <Plus className="h-3.5 w-3.5 shrink-0" strokeWidth={1.5} />,
          allowedRoles: MODULE_ROLES.procurement_create,
        },
        {
          label: "Goods Receipts (NIR)",
          href: "/finance/nir",
          icon: <Warehouse className="h-3.5 w-3.5 shrink-0" strokeWidth={1.5} />,
          allowedRoles: MODULE_ROLES.finance_nir,
        },
      ],
    },
    {
      group: "Finance & AP",
      items: [
        {
          label: "Invoices AP",
          href: "/finance/invoices",
          icon: <Receipt className="h-3.5 w-3.5 shrink-0" strokeWidth={1.5} />,
          badgeCount: scadenteCount,
          badgeTone: "rose",
          allowedRoles: MODULE_ROLES.finance_invoices,
        },
        {
          label: "3-Way Match",
          href: "/finance/reconciliation-3way",
          icon: <Scale className="h-3.5 w-3.5 shrink-0" strokeWidth={1.5} />,
          allowedRoles: MODULE_ROLES.finance_reconciliation,
        },
        {
          label: "Payment Orders",
          href: "/finance/payment-orders",
          icon: <CreditCard className="h-3.5 w-3.5 shrink-0" strokeWidth={1.5} />,
          allowedRoles: MODULE_ROLES.finance_payments,
        },
      ],
    },
    {
      group: "Quality & AVL",
      items: [
        {
          label: "Suppliers (AVL)",
          href: "/quality/suppliers",
          icon: <Users className="h-3.5 w-3.5 shrink-0" strokeWidth={1.5} />,
          allowedRoles: MODULE_ROLES.quality_suppliers,
        },
        {
          label: "AQL Inspections",
          href: "/quality/inspections",
          icon: <ShieldCheck className="h-3.5 w-3.5 shrink-0" strokeWidth={1.5} />,
          allowedRoles: MODULE_ROLES.quality_inspections,
        },
        {
          label: "NCR-8D Reports",
          href: "/quality/ncr",
          icon: <AlertTriangle className="h-3.5 w-3.5 shrink-0" strokeWidth={1.5} />,
          badgeCount: openNcrsCount,
          badgeTone: "amber",
          allowedRoles: MODULE_ROLES.quality_ncr,
        },
      ],
    },
    {
      group: "System",
      items: [
        {
          label: "Document DMS",
          href: "/system/documents",
          icon: <Archive className="h-3.5 w-3.5 shrink-0" strokeWidth={1.5} />,
          allowedRoles: MODULE_ROLES.system_documents,
        },
        {
          label: "REST HAL Explorer",
          href: "/system/data-rest",
          icon: <Database className="h-3.5 w-3.5 shrink-0" strokeWidth={1.5} />,
          allowedRoles: MODULE_ROLES.system_datarest,
        },
      ],
    },
  ];

  const railContent = (
    <aside
      aria-label="Primary ERP Navigation"
      className={cn(
        "flex flex-col h-full bg-white dark:bg-[#111113] border-r border-slate-200 dark:border-zinc-800 select-none transition-[width] duration-100 ease-out shrink-0",
        sidebarCollapsed ? "w-[48px]" : "w-[220px]"
      )}
    >
      {/* Top Brand Anchor (44px matching TopBar) */}
      <div
        className={cn(
          "h-11 flex items-center border-b border-slate-200 dark:border-zinc-800 shrink-0",
          sidebarCollapsed ? "justify-center px-1" : "justify-between px-3"
        )}
      >
        <BrandLogo
          size="sm"
          showWordmark={!sidebarCollapsed}
          subtitle="ENTERPRISE ERP"
          to="/"
          onClick={() => setMobileNavOpen(false)}
        />
      </div>

      {/* Navigation Module Groups */}
      <nav className="flex-1 overflow-y-auto py-2 px-1.5 space-y-3">
        {navGroups.map((grp) => {
          const visibleItems = grp.items.filter((item) => hasRole(currentRole, item.allowedRoles));
          if (visibleItems.length === 0) return null;

          return (
            <div key={grp.group} className="space-y-0.5">
              {!sidebarCollapsed && (
                <div className="px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400 dark:text-zinc-500">
                  {grp.group}
                </div>
              )}
              {visibleItems.map((item) => {
                const isHomeActive = item.href === "/" && location.pathname === "/home";
                return (
                  <NavLink
                    key={item.href}
                    to={item.href}
                    end={item.exact}
                    onClick={() => setMobileNavOpen(false)}
                    title={sidebarCollapsed ? item.label : undefined}
                    className={({ isActive }) => {
                      const active = isActive || isHomeActive;
                      return cn(
                        "flex items-center rounded-[4px] text-[12.5px] transition-colors duration-100 h-7",
                        sidebarCollapsed ? "justify-center px-0" : "justify-between px-2 gap-2",
                        active
                          ? "bg-[#002B5B]/10 text-[#002B5B] dark:bg-[#002B5B]/50 dark:text-sky-300 font-semibold"
                          : "text-slate-600 dark:text-zinc-400 hover:bg-[#F1F5F9] dark:hover:bg-[#18181B] hover:text-slate-900 dark:hover:text-zinc-100 font-medium"
                      );
                    }}
                  >
                    <span className="flex items-center gap-2 min-w-0">
                      {item.icon}
                      {!sidebarCollapsed && <span className="truncate">{item.label}</span>}
                    </span>
                    {!sidebarCollapsed && item.badgeCount !== undefined && item.badgeCount > 0 && (
                      <span
                        className={cn(
                          "px-1.5 py-0.5 text-[10px] font-mono font-semibold rounded-[2px] tabular-nums leading-none border",
                          item.badgeTone === "rose"
                            ? "bg-rose-500/10 text-rose-700 dark:text-rose-400 border-rose-500/20"
                            : "bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-500/20"
                        )}
                      >
                        {item.badgeCount}
                      </span>
                    )}
                  </NavLink>
                );
              })}
            </div>
          );
        })}
      </nav>

      {/* Bottom Collapse Trigger */}
      <div className="border-t border-slate-200 dark:border-zinc-800 p-1.5 shrink-0 hidden lg:flex items-center justify-between">
        {!sidebarCollapsed && (
          <span className="px-1.5 text-[10px] font-mono text-slate-400 dark:text-zinc-500">
            P2P • v3.3
          </span>
        )}
        <button
          type="button"
          onClick={toggleSidebar}
          title={sidebarCollapsed ? "Expand navigation rail" : "Collapse navigation rail"}
          aria-label={sidebarCollapsed ? "Expand navigation rail" : "Collapse navigation rail"}
          className={cn(
            "inline-flex items-center justify-center h-7 w-7 rounded-[4px] text-slate-500 dark:text-zinc-400 hover:bg-[#F1F5F9] dark:hover:bg-[#18181B] hover:text-slate-900 dark:hover:text-zinc-100 transition-colors duration-100 cursor-pointer",
            sidebarCollapsed && "mx-auto"
          )}
        >
          {sidebarCollapsed ? (
            <PanelLeftOpen className="h-3.5 w-3.5" strokeWidth={1.5} />
          ) : (
            <PanelLeftClose className="h-3.5 w-3.5" strokeWidth={1.5} />
          )}
        </button>
      </div>
    </aside>
  );

  return (
    <>
      {/* Desktop Rail */}
      <div className="hidden lg:block h-screen sticky top-0 z-30">{railContent}</div>

      {/* Mobile Drawer Overlay */}
      {mobileNavOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-950/40 dark:bg-black/60"
            onClick={() => setMobileNavOpen(false)}
          />
          <div className="relative z-10 h-full">{railContent}</div>
        </div>
      )}
    </>
  );
}
