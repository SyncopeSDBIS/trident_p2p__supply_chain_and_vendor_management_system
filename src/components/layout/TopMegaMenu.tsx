import React, { useEffect, useMemo, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import {
  AlertTriangle,
  Archive,
  ArrowUpRight,
  BarChart3,
  BookOpen,
  ChevronDown,
  Clock,
  CreditCard,
  Database,
  FileText,
  HelpCircle,
  LayoutGrid,
  LogOut,
  Moon,
  PanelLeft,
  Plus,
  Receipt,
  Scale,
  Search,
  Shield,
  ShieldCheck,
  Star,
  Sun,
  Users,
  Warehouse,
  X,
} from "lucide-react";
import { BrandLogo } from "@/components/brand/BrandLogo";
import { DynamicBreadcrumbs } from "./DynamicBreadcrumbs";
import { SystemHealthBadge } from "./SystemHealthBadge";
import { CurrencySelectorButton } from "./CurrencySelectorButton";
import { useUiStore } from "@/store/useUiStore";
import { useBreadcrumbContext } from "@/context/BreadcrumbContext";
import { useCurrency } from "@/context/CurrencyContext";
import { authService } from "@/services/authService";
import { comandaService } from "@/services/comandaService";
import { facturaService } from "@/services/facturaService";
import { calitateService } from "@/services/calitateService";
import { queryClient } from "@/lib/queryClient";
import {
  canAccessModule,
  canPerformAction,
  CanonicalRole,
  getRoleCode,
  hasRole,
  MODULE_ROLES,
  ROLE_OPTIONS,
} from "@/lib/rbac";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn, formatCurrency, formatDisplayId } from "@/lib/utils";

const RECENT_ROUTES_STORAGE_KEY = "trident_recent_routes_v1";

interface RecentRouteEntry {
  path: string;
  label: string;
  code: string;
  visitedAt: number;
}

function loadRecentRoutes(): RecentRouteEntry[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(RECENT_ROUTES_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

type DomainKey = "all" | "overview" | "procurement" | "finance" | "quality" | "system";

interface MegaMenuItem {
  code: string;
  label: string;
  description: string;
  href: string;
  icon: React.ReactNode;
  badgeCount?: number;
  allowedRoles?: readonly CanonicalRole[];
}

interface MegaMenuDomain {
  key: Exclude<DomainKey, "all">;
  label: string;
  subtitle: string;
  pathPrefixes: string[];
  badgeCount?: number;
  items: MegaMenuItem[];
}

function getMonogram(username: string): string {
  const clean = username.trim().replace(/[^a-zA-Z0-9 ]/g, "");
  if (!clean) return "ER";
  const parts = clean.split(/\s+/);
  if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
  return clean.slice(0, 2).toUpperCase();
}

export function TopMegaMenu() {
  const navigate = useNavigate();
  const location = useLocation();
  const [openDomain, setOpenDomain] = useState<DomainKey | null>(null);
  const [moduleFilter, setModuleFilter] = useState("");
  const [recentRoutes, setRecentRoutes] = useState<RecentRouteEntry[]>(loadRecentRoutes);
  const megaRef = useRef<HTMLDivElement>(null);
  const filterInputRef = useRef<HTMLInputElement>(null);

  const {
    setCommandPaletteOpen,
    tableDensity,
    setTableDensity,
    theme,
    toggleTheme,
    toggleNavLayout,
    pushToast,
  } = useUiStore();
  const { pins, removePin } = useBreadcrumbContext();
  const { reportingCurrency, fxSnapshot, convertToReporting } = useCurrency();

  const currentRole = authService.getCurrentRole();
  const currentUsername = authService.getCurrentUsername();
  const monogram = getMonogram(currentUsername);
  const canImpersonate = canPerformAction(currentRole, "admin:impersonate");
  const canCreateOrder = canPerformAction(currentRole, "po:create");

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

  const pendingOrders = useMemo(
    () =>
      comenzi.filter(
        (c) => c.stareComanda === "Solicitat" || (c as { stare?: string }).stare === "Solicitat"
      ),
    [comenzi]
  );
  const inTransitOrdersCount = useMemo(
    () =>
      comenzi.filter((c) => {
        const state = String(c.stareComanda || (c as { stare?: string }).stare || "");
        return state === "InTranzit" || state === "Expediat";
      }).length,
    [comenzi]
  );
  const committedVolumeReporting = useMemo(() => {
    if (comenzi.length === 0) return null;
    let total = 0;
    for (const po of comenzi) {
      const amount = po.valoareTotalaEstimata ?? 0;
      const converted = convertToReporting(amount, po.moneda || "RON");
      if (converted === null) {
        if (amount !== 0) return null;
        continue;
      }
      total += converted;
    }
    return total;
  }, [comenzi, convertToReporting]);

  const dueExposureReporting = useMemo(() => {
    if (facturiScadente.length === 0) return null;
    let total = 0;
    for (const inv of facturiScadente) {
      const amount = inv.restDePlata ?? inv.valoareTotala ?? 0;
      const converted = convertToReporting(amount, inv.moneda || "RON");
      if (converted === null) {
        if (amount !== 0) return null;
        continue;
      }
      total += converted;
    }
    return total;
  }, [facturiScadente, convertToReporting]);

  const blockedVendorInvoicesCount = useMemo(
    () => facturiScadente.filter((inv) => inv.furnizorBlocat).length,
    [facturiScadente]
  );

  const openNcrs = useMemo(
    () =>
      ncrs.filter(
        (n) =>
          n.stareNcr !== "Inchis" &&
          n.stareNcr !== "Anulat" &&
          (n as { stare?: string }).stare !== "INCHIS"
      ),
    [ncrs]
  );
  const escalatedNcrsCount = useMemo(
    () => openNcrs.filter((n) => n.stareNcr === "Escaladat").length,
    [openNcrs]
  );

  const pendingOrdersCount = pendingOrders.length;
  const scadenteCount = facturiScadente.length;
  const openNcrsCount = openNcrs.length;

  useEffect(() => {
    setOpenDomain(null);
    setModuleFilter("");
  }, [location.pathname]);

  useEffect(() => {
    if (!openDomain) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (megaRef.current && !megaRef.current.contains(e.target as Node)) {
        setOpenDomain(null);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpenDomain(null);
    };
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleEsc);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleEsc);
    };
  }, [openDomain]);

  useEffect(() => {
    if (openDomain === "all") {
      window.setTimeout(() => filterInputRef.current?.focus(), 40);
    }
  }, [openDomain]);

  const domains: MegaMenuDomain[] = useMemo(() => {
    const raw: MegaMenuDomain[] = [
      {
        key: "overview",
        label: "Overview",
        subtitle: "Executive telemetry & role command center",
        pathPrefixes: ["/", "/home", "/dashboard"],
        items: [
          {
            code: "OV-01",
            label: "Command Center",
            description: "Operational queues & authorized ERP modules",
            href: "/",
            icon: <LayoutGrid className="h-4 w-4" strokeWidth={1.5} />,
          },
          {
            code: "OV-02",
            label: "Control Tower Dashboard",
            description: "Live FX-normalized KPIs, trends & action queue",
            href: "/dashboard",
            icon: <BarChart3 className="h-4 w-4" strokeWidth={1.5} />,
          },
        ],
      },
      {
        key: "procurement",
        label: "Procurement",
        subtitle: "Purchase orders, approvals & warehouse intake",
        pathPrefixes: ["/procurement", "/finance/nir"],
        badgeCount: pendingOrdersCount,
        items: [
          {
            code: "PO-01",
            label: "Purchase Orders",
            description: "Order ledger, threshold approvals & lot tracking",
            href: "/procurement/orders",
            icon: <FileText className="h-4 w-4" strokeWidth={1.5} />,
            badgeCount: pendingOrdersCount,
            allowedRoles: MODULE_ROLES.procurement_orders,
          },
          {
            code: "PO-02",
            label: "Create Purchase Order",
            description: "Issue new multi-line procurement order",
            href: "/procurement/orders/new",
            icon: <Plus className="h-4 w-4" strokeWidth={1.5} />,
            allowedRoles: MODULE_ROLES.procurement_create,
          },
          {
            code: "GR-01",
            label: "Goods Receipts (NIR)",
            description: "Warehouse reception notes & physical lot logs",
            href: "/finance/nir",
            icon: <Warehouse className="h-4 w-4" strokeWidth={1.5} />,
            allowedRoles: MODULE_ROLES.finance_nir,
          },
        ],
      },
      {
        key: "finance",
        label: "Finance",
        subtitle: "Accounts payable, 3-way match & treasury",
        pathPrefixes: [
          "/finance/invoices",
          "/finance/reconciliation-3way",
          "/finance/payment-orders",
        ],
        badgeCount: scadenteCount,
        items: [
          {
            code: "AP-01",
            label: "Invoices Payable",
            description: "Supplier AP ledger, due dates & balances",
            href: "/finance/invoices",
            icon: <Receipt className="h-4 w-4" strokeWidth={1.5} />,
            badgeCount: scadenteCount,
            allowedRoles: MODULE_ROLES.finance_invoices,
          },
          {
            code: "AP-02",
            label: "3-Way Matching",
            description: "PO vs. Multi-NIR vs. Invoice variance control",
            href: "/finance/reconciliation-3way",
            icon: <Scale className="h-4 w-4" strokeWidth={1.5} />,
            allowedRoles: MODULE_ROLES.finance_reconciliation,
          },
          {
            code: "TR-01",
            label: "Payment Orders & Stripe",
            description: "Disbursements, Stripe checkout & IBAN settlement",
            href: "/finance/payment-orders",
            icon: <CreditCard className="h-4 w-4" strokeWidth={1.5} />,
            allowedRoles: MODULE_ROLES.finance_payments,
          },
        ],
      },
      {
        key: "quality",
        label: "Quality",
        subtitle: "Vendor AVL compliance, AQL & CAPA",
        pathPrefixes: ["/quality"],
        badgeCount: openNcrsCount,
        items: [
          {
            code: "QA-01",
            label: "Suppliers (AVL)",
            description: "Approved vendor catalog & quality scorecards",
            href: "/quality/suppliers",
            icon: <Users className="h-4 w-4" strokeWidth={1.5} />,
            allowedRoles: MODULE_ROLES.quality_suppliers,
          },
          {
            code: "QA-02",
            label: "AQL Inspections",
            description: "ISO 2859-1 sampling plans & lot verdicts",
            href: "/quality/inspections",
            icon: <ShieldCheck className="h-4 w-4" strokeWidth={1.5} />,
            allowedRoles: MODULE_ROLES.quality_inspections,
          },
          {
            code: "QA-03",
            label: "NCR-8D Reports",
            description: "Non-conformance tickets & CAPA resolution",
            href: "/quality/ncr",
            icon: <AlertTriangle className="h-4 w-4" strokeWidth={1.5} />,
            badgeCount: openNcrsCount,
            allowedRoles: MODULE_ROLES.quality_ncr,
          },
        ],
      },
      {
        key: "system",
        label: "System",
        subtitle: "DMS archive & Richardson Level 3 audit",
        pathPrefixes: ["/system"],
        items: [
          {
            code: "SY-01",
            label: "Document Archive (DMS)",
            description: "Attachments for POs, invoices & NCR dossiers",
            href: "/system/documents",
            icon: <Archive className="h-4 w-4" strokeWidth={1.5} />,
          },
          {
            code: "SY-02",
            label: "HATEOAS Explorer",
            description: "Spring Data REST HAL/JSON & ALPS navigator",
            href: "/system/data-rest",
            icon: <Database className="h-4 w-4" strokeWidth={1.5} />,
            allowedRoles: MODULE_ROLES.system_datarest,
          },
          {
            code: "SY-03",
            label: "Workflow & Help Guide",
            description: "Live pipeline state counts, dictionary & RBAC rules",
            href: "/system/help",
            icon: <BookOpen className="h-4 w-4" strokeWidth={1.5} />,
          },
        ],
      },
    ];

    return raw
      .map((d) => ({
        ...d,
        items: d.items.filter((item) => hasRole(currentRole, item.allowedRoles)),
      }))
      .filter((d) => d.items.length > 0);
  }, [currentRole, pendingOrdersCount, scadenteCount, openNcrsCount]);

  const allAuthorizedItems = useMemo(() => domains.flatMap((d) => d.items), [domains]);

  // Track real visited ERP routes in localStorage (max 5)
  useEffect(() => {
    const matched = allAuthorizedItems.find((item) =>
      item.href === "/"
        ? location.pathname === "/" || location.pathname === "/home"
        : location.pathname === item.href
    );
    if (!matched) return;

    setRecentRoutes((prev) => {
      const next: RecentRouteEntry[] = [
        { path: matched.href, label: matched.label, code: matched.code, visitedAt: Date.now() },
        ...prev.filter((r) => r.path !== matched.href),
      ].slice(0, 5);
      try {
        localStorage.setItem(RECENT_ROUTES_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // ignore storage quota errors
      }
      return next;
    });
  }, [location.pathname, allAuthorizedItems]);

  const activeRouteDomain = useMemo(() => {
    const p = location.pathname;
    if (p === "/" || p === "/home" || p.startsWith("/dashboard")) return "overview";
    if (p.startsWith("/procurement") || p.startsWith("/finance/nir")) return "procurement";
    if (p.startsWith("/finance")) return "finance";
    if (p.startsWith("/quality")) return "quality";
    if (p.startsWith("/system")) return "system";
    return null;
  }, [location.pathname]);

  const displayedDomains = useMemo(() => {
    const base =
      openDomain && openDomain !== "all" ? domains.filter((d) => d.key === openDomain) : domains;

    const q = moduleFilter.trim().toLowerCase();
    if (!q) return base;

    return base
      .map((d) => ({
        ...d,
        items: d.items.filter(
          (i) =>
            i.label.toLowerCase().includes(q) ||
            i.description.toLowerCase().includes(q) ||
            i.code.toLowerCase().includes(q)
        ),
      }))
      .filter((d) => d.items.length > 0);
  }, [domains, openDomain, moduleFilter]);

  const firstFilteredItem = useMemo(
    () => (moduleFilter.trim() ? (displayedDomains[0]?.items[0] ?? null) : null),
    [displayedDomains, moduleFilter]
  );

  const fxSummaryPairs = useMemo(() => {
    if (!fxSnapshot?.ratesToBase) return [];
    const base = fxSnapshot.baseCurrency;
    const candidates = ["EUR", "USD", "GBP", "RON"].filter((c) => c !== base);
    return candidates
      .map((ccy) => {
        const rateToBase = fxSnapshot.ratesToBase[ccy];
        if (!rateToBase || rateToBase <= 0) return null;
        return {
          pair: `1 ${ccy}`,
          value: `${rateToBase.toFixed(4)} ${base}`,
        };
      })
      .filter((x): x is { pair: string; value: string } => x !== null)
      .slice(0, 3);
  }, [fxSnapshot]);

  const handleRoleSwitch = async (role: string) => {
    try {
      await authService.impersonateRole(role);
      queryClient.clear();
      window.location.reload();
    } catch {
      pushToast({
        variant: "error",
        title: "Role Switch Rejected",
        description: "Backend policy denied impersonation for this role.",
      });
    }
  };

  const handleLogout = () => {
    queryClient.clear();
    authService.logout();
    navigate("/login");
  };

  const toggleDomain = (key: DomainKey) => {
    setModuleFilter("");
    setOpenDomain((prev) => (prev === key ? null : key));
  };

  const goTo = (href: string) => {
    setOpenDomain(null);
    setModuleFilter("");
    navigate(href);
  };

  return (
    <div ref={megaRef} className="sticky top-0 z-30 w-full shrink-0">
      {/* Primary Enterprise ERP Topbar */}
      <header className="w-full h-11 border-b border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#111113]">
        <div className="flex h-full items-center justify-between px-3 sm:px-4 gap-3">
          {/* Left: Brand + All Modules Launcher + Per-Domain ERP Tabs */}
          <div className="flex items-center h-full gap-2 min-w-0">
            <BrandLogo size="sm" subtitle="ERP" to="/" />

            <div className="h-4 w-px bg-slate-200 dark:bg-zinc-800 mx-1 hidden sm:block" />

            {/* All Modules Directory Button */}
            <button
              type="button"
              onClick={() => toggleDomain("all")}
              aria-expanded={openDomain === "all"}
              title="Open full ERP module directory"
              className={cn(
                "inline-flex items-center gap-1.5 h-7 px-2 text-[11.5px] font-medium rounded-[4px] border transition-colors cursor-pointer shrink-0",
                openDomain === "all"
                  ? "bg-[#002B5B] text-white border-[#002B5B] dark:bg-[#38BDF8] dark:text-[#09090B] dark:border-[#38BDF8]"
                  : "border-slate-200 dark:border-zinc-800 bg-[#F8FAFC] dark:bg-[#18181B] text-slate-700 dark:text-zinc-200 hover:bg-slate-100 dark:hover:bg-zinc-800"
              )}
            >
              <LayoutGrid className="h-3.5 w-3.5" strokeWidth={1.6} />
              <span className="hidden sm:inline">Modules</span>
            </button>

            {/* Enterprise Domain Navigation Tabs */}
            <nav
              aria-label="ERP Domains"
              className="hidden lg:flex items-center h-full gap-0.5 ml-1"
            >
              {domains.map((domain) => {
                const isOpen = openDomain === domain.key;
                const isCurrent = activeRouteDomain === domain.key;
                return (
                  <button
                    key={domain.key}
                    type="button"
                    onClick={() => toggleDomain(domain.key)}
                    aria-expanded={isOpen}
                    className={cn(
                      "relative h-full px-2.5 inline-flex items-center gap-1.5 text-xs font-medium transition-colors cursor-pointer",
                      isOpen || isCurrent
                        ? "text-[#002B5B] dark:text-[#38BDF8]"
                        : "text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-zinc-100"
                    )}
                  >
                    <span>{domain.label}</span>
                    {domain.badgeCount !== undefined && domain.badgeCount > 0 && (
                      <span className="px-1.5 py-px text-[9.5px] font-mono font-semibold rounded-full bg-amber-500/15 text-amber-700 dark:text-amber-400 tabular-nums">
                        {domain.badgeCount}
                      </span>
                    )}
                    <ChevronDown
                      className={cn(
                        "h-3 w-3 opacity-55 transition-transform duration-150",
                        isOpen && "rotate-180 opacity-100"
                      )}
                      strokeWidth={1.75}
                    />
                    {(isCurrent || isOpen) && (
                      <span
                        aria-hidden="true"
                        className="absolute bottom-0 left-2 right-2 h-[2px] bg-[#002B5B] dark:bg-[#38BDF8] rounded-t-full"
                      />
                    )}
                  </button>
                );
              })}
            </nav>
          </div>

          {/* Right: API Status, Command, Sidebar Toggle, Density, Theme, Role, User */}
          <div className="flex items-center gap-1.5 shrink-0">
            <SystemHealthBadge />

            <button
              type="button"
              onClick={() => setCommandPaletteOpen(true)}
              className="hidden md:inline-flex items-center justify-between gap-2.5 h-7 px-2 text-xs text-slate-500 dark:text-zinc-400 bg-[#F8FAFC] dark:bg-[#09090B] border border-slate-200 dark:border-zinc-800 rounded-[4px] hover:border-slate-300 dark:hover:border-zinc-700 transition-colors cursor-pointer"
            >
              <span className="flex items-center gap-1.5">
                <Search className="h-3 w-3 text-slate-400 dark:text-zinc-500" strokeWidth={1.5} />
                <span>Command</span>
              </span>
              <kbd className="font-mono text-[10px] font-medium text-slate-500 dark:text-zinc-400 bg-white dark:bg-[#111113] border border-slate-200 dark:border-zinc-800 rounded-[2px] px-1">
                ⌘K
              </kbd>
            </button>

            <button
              type="button"
              onClick={toggleNavLayout}
              title="Switch to Sidebar navigation"
              className="inline-flex items-center gap-1 h-7 px-2 text-[11px] font-medium rounded-[4px] border border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#111113] text-slate-700 dark:text-zinc-300 hover:bg-[#F1F5F9] dark:hover:bg-[#18181B] cursor-pointer"
            >
              <PanelLeft className="h-3 w-3 text-[#002B5B] dark:text-[#38BDF8]" strokeWidth={1.5} />
              <span className="hidden sm:inline">Sidebar</span>
            </button>

            <CurrencySelectorButton />

            <button
              type="button"
              onClick={() => setTableDensity(tableDensity === "compact" ? "normal" : "compact")}
              className="hidden xl:inline-flex items-center gap-1 h-7 px-2 text-[11px] font-medium rounded-[4px] border border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#111113] text-slate-600 dark:text-zinc-400 hover:bg-[#F1F5F9] dark:hover:bg-[#18181B] cursor-pointer"
              title="Toggle grid density"
            >
              <span>Grid:</span>
              <span className="font-mono font-semibold text-slate-900 dark:text-zinc-100 uppercase">
                {tableDensity === "compact" ? "Dense" : "Std"}
              </span>
            </button>

            <button
              type="button"
              onClick={() => navigate("/system/help")}
              aria-label="ERP Workflow & Help Guide"
              title="ERP Workflow Diagrams, Status Dictionary & Rules"
              className="inline-flex items-center justify-center h-7 w-7 rounded-[4px] border border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#111113] text-slate-600 dark:text-zinc-300 hover:bg-[#F1F5F9] dark:hover:bg-[#18181B] hover:text-[#002B5B] dark:hover:text-[#38BDF8] cursor-pointer"
            >
              <HelpCircle className="h-3.5 w-3.5" strokeWidth={1.6} />
            </button>

            <button
              type="button"
              onClick={toggleTheme}
              aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
              className="inline-flex items-center justify-center h-7 w-7 rounded-[4px] border border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#111113] text-slate-600 dark:text-zinc-300 hover:bg-[#F1F5F9] dark:hover:bg-[#18181B] cursor-pointer"
            >
              {theme === "dark" ? (
                <Sun className="h-3.5 w-3.5" strokeWidth={1.5} />
              ) : (
                <Moon className="h-3.5 w-3.5" strokeWidth={1.5} />
              )}
            </button>

            {canImpersonate && (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button
                    type="button"
                    className="inline-flex items-center gap-1.5 h-7 px-2 text-[11px] font-medium rounded-[4px] border border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#111113] text-slate-800 dark:text-zinc-200 hover:bg-[#F1F5F9] dark:hover:bg-[#18181B] cursor-pointer"
                  >
                    <Shield
                      className="h-3 w-3 text-[#002B5B] dark:text-sky-400"
                      strokeWidth={1.5}
                    />
                    <span className="hidden sm:inline font-mono max-w-[100px] truncate">
                      {getRoleCode(currentRole)}
                    </span>
                    <ChevronDown className="h-3 w-3 opacity-50" strokeWidth={1.5} />
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-60 p-1">
                  <div className="px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400 dark:text-zinc-500">
                    Impersonate Role Context
                  </div>
                  <DropdownMenuSeparator />
                  {ROLE_OPTIONS.map((r) => (
                    <DropdownMenuItem
                      key={r.role}
                      onClick={() => void handleRoleSwitch(r.role)}
                      className={`text-xs py-1 cursor-pointer ${
                        currentRole === r.role
                          ? "font-semibold bg-[#002B5B]/10 text-[#002B5B] dark:bg-[#002B5B]/40 dark:text-sky-300"
                          : ""
                      }`}
                    >
                      {r.label} ({r.code})
                    </DropdownMenuItem>
                  ))}
                </DropdownMenuContent>
              </DropdownMenu>
            )}

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  aria-label="Operator menu"
                  className="inline-flex items-center justify-center h-7 w-7 rounded-full bg-[#002B5B] text-white text-[10.5px] font-semibold border border-sky-400/30 hover:bg-[#0A4D96] cursor-pointer"
                >
                  {monogram}
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-48 p-1">
                <div className="px-2 py-1.5 text-xs">
                  <div className="font-semibold text-slate-900 dark:text-zinc-100 truncate">
                    {currentUsername}
                  </div>
                  <div className="text-[10.5px] font-mono text-slate-500 dark:text-zinc-400">
                    {getRoleCode(currentRole)}
                  </div>
                </div>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  onClick={handleLogout}
                  className="text-xs text-rose-600 dark:text-rose-400 cursor-pointer gap-2"
                >
                  <LogOut className="h-3.5 w-3.5" strokeWidth={1.5} />
                  <span>Sign Out</span>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      </header>

      {/* Sub-bar with Enterprise BreadcrumbsBar */}
      <div className="w-full h-9 px-3 sm:px-4 border-b border-slate-200/80 dark:border-zinc-800/80 bg-[#F8FAFC] dark:bg-[#09090B] flex items-center">
        <DynamicBreadcrumbs />
      </div>

      {/* Backdrop Scrim + Enterprise 2-Zone Mega-Menu Drawer */}
      {openDomain && (
        <>
          <div
            onClick={() => setOpenDomain(null)}
            className="fixed inset-x-0 top-11 bottom-0 z-30 bg-slate-950/15 dark:bg-black/45 backdrop-blur-[1px]"
            aria-hidden="true"
          />

          <div className="absolute left-0 right-0 top-11 z-40 border-b border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#111113] shadow-xl">
            {/* Quick Transaction-Code Filter Header when viewing All Modules */}
            {openDomain === "all" && (
              <div className="border-b border-slate-100 dark:border-zinc-800/80 bg-[#F8FAFC] dark:bg-[#09090B]/60">
                <div className="max-w-7xl mx-auto px-4 py-2 flex flex-wrap items-center justify-between gap-2">
                  <div className="relative flex-1 max-w-md">
                    <Search
                      className="h-3.5 w-3.5 text-slate-400 dark:text-zinc-500 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none"
                      strokeWidth={1.5}
                    />
                    <input
                      ref={filterInputRef}
                      type="text"
                      value={moduleFilter}
                      onChange={(e) => setModuleFilter(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" && firstFilteredItem) {
                          e.preventDefault();
                          goTo(firstFilteredItem.href);
                        }
                      }}
                      placeholder="Jump by transaction code or module (e.g. PO-01, AP-02, QA-03, SY-03)..."
                      className="w-full h-7 pl-8 pr-24 text-xs rounded-[4px] border border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#111113] text-slate-900 dark:text-zinc-100 placeholder:text-slate-400 focus:outline-none focus:border-[#002B5B] dark:focus:border-[#38BDF8]"
                    />
                    {firstFilteredItem && (
                      <span className="absolute right-2 top-1/2 -translate-y-1/2 font-mono text-[10px] text-[#002B5B] dark:text-[#38BDF8] bg-[#EFF6FF] dark:bg-[#0A4D96]/30 border border-[#002B5B]/20 dark:border-[#38BDF8]/30 px-1.5 py-px rounded-[2px] pointer-events-none">
                        ↵ {firstFilteredItem.code}
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-3 font-mono text-[10.5px] text-slate-500 dark:text-zinc-400 tabular-nums">
                    <span>{allAuthorizedItems.length} authorized modules</span>
                    {canReadOrders && <span>· {comenzi.length} POs</span>}
                    {canReadInvoices && <span>· {scadenteCount} AP due</span>}
                    {canReadNcrs && <span>· {openNcrsCount} open NCR</span>}
                  </div>
                </div>
              </div>
            )}

            {/* Main 2-Zone Grid: Left Modules & Live Domain Queue + Right Workspace Rail */}
            <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-slate-100 dark:divide-zinc-800/80">
              {/* Left Zone: Structured Domain Columns + Live Operational Context */}
              <div className="p-4 lg:col-span-9 space-y-4">
                <div
                  className={cn(
                    "grid gap-5",
                    openDomain === "all"
                      ? "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3"
                      : "grid-cols-1"
                  )}
                >
                  {displayedDomains.length === 0 ? (
                    <div className="py-6 text-xs text-slate-500 dark:text-zinc-400">
                      No authorized modules match &ldquo;{moduleFilter}&rdquo;.
                    </div>
                  ) : (
                    displayedDomains.map((domain) => (
                      <div key={domain.key} className="space-y-2">
                        <div className="flex items-center justify-between px-2 pb-1 border-b border-slate-100 dark:border-zinc-800/80">
                          <div>
                            <div className="text-[10.5px] font-semibold uppercase tracking-wider text-slate-800 dark:text-zinc-200">
                              {domain.label}
                            </div>
                            {openDomain !== "all" && (
                              <div className="text-[11px] text-slate-500 dark:text-zinc-400">
                                {domain.subtitle}
                              </div>
                            )}
                          </div>
                          {domain.badgeCount !== undefined && domain.badgeCount > 0 && (
                            <span className="px-1.5 py-0.5 text-[10px] font-mono font-semibold rounded-[3px] bg-amber-500/15 text-amber-700 dark:text-amber-400 tabular-nums">
                              {domain.badgeCount} pending
                            </span>
                          )}
                        </div>

                        <div
                          className={cn(
                            "grid gap-1",
                            openDomain !== "all" ? "grid-cols-1 sm:grid-cols-3" : "grid-cols-1"
                          )}
                        >
                          {domain.items.map((item) => {
                            const isActive =
                              item.href === "/"
                                ? location.pathname === "/" || location.pathname === "/home"
                                : location.pathname === item.href ||
                                  (item.href !== "/procurement/orders" &&
                                    location.pathname.startsWith(item.href));

                            return (
                              <button
                                key={item.href}
                                type="button"
                                onClick={() => goTo(item.href)}
                                className={cn(
                                  "group w-full text-left flex items-start gap-2.5 p-2 rounded-[4px] border transition-colors cursor-pointer",
                                  isActive
                                    ? "border-[#002B5B]/25 bg-[#EFF6FF]/70 dark:border-[#38BDF8]/30 dark:bg-[#0A4D96]/15"
                                    : "border-transparent hover:border-slate-200 dark:hover:border-zinc-800 hover:bg-[#F8FAFC] dark:hover:bg-[#18181B]"
                                )}
                              >
                                <span
                                  className={cn(
                                    "mt-0.5 p-1.5 rounded-[4px] border shrink-0 transition-colors",
                                    isActive
                                      ? "bg-[#002B5B] text-white border-[#002B5B] dark:bg-[#38BDF8] dark:text-[#09090B] dark:border-[#38BDF8]"
                                      : "bg-white dark:bg-[#09090B] border-slate-200 dark:border-zinc-800 text-[#002B5B] dark:text-[#38BDF8] group-hover:border-[#002B5B]/30 dark:group-hover:border-[#38BDF8]/40"
                                  )}
                                >
                                  {item.icon}
                                </span>
                                <span className="min-w-0 flex-1">
                                  <span className="flex items-center justify-between gap-2">
                                    <span className="text-xs font-semibold text-slate-900 dark:text-zinc-100 truncate">
                                      {item.label}
                                    </span>
                                    <span className="flex items-center gap-1 shrink-0">
                                      {item.badgeCount !== undefined && item.badgeCount > 0 && (
                                        <span className="px-1.5 py-px text-[9.5px] font-mono font-semibold rounded-[2px] bg-amber-500/15 text-amber-700 dark:text-amber-400 tabular-nums">
                                          {item.badgeCount}
                                        </span>
                                      )}
                                      <span className="font-mono text-[9.5px] text-slate-400 dark:text-zinc-500">
                                        {item.code}
                                      </span>
                                    </span>
                                  </span>
                                  <span className="block text-[11px] text-slate-500 dark:text-zinc-400 truncate mt-0.5">
                                    {item.description}
                                  </span>
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    ))
                  )}
                </div>

                {/* Live Domain Operational Summary & Actionable Deep-Links (100% Real PostgreSQL Data) */}
                {openDomain === "procurement" && canReadOrders && (
                  <div className="pt-3 border-t border-slate-100 dark:border-zinc-800/80 space-y-2.5">
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                      <div className="px-2.5 py-1.5 rounded-[4px] border border-slate-200/80 dark:border-zinc-800 bg-[#F8FAFC] dark:bg-[#09090B]/60">
                        <div className="text-[10px] uppercase tracking-wider text-slate-500 dark:text-zinc-400">
                          Total Orders
                        </div>
                        <div className="text-sm font-mono font-semibold text-slate-900 dark:text-zinc-100 tabular-nums">
                          {comenzi.length}
                        </div>
                      </div>
                      <div className="px-2.5 py-1.5 rounded-[4px] border border-slate-200/80 dark:border-zinc-800 bg-[#F8FAFC] dark:bg-[#09090B]/60">
                        <div className="text-[10px] uppercase tracking-wider text-slate-500 dark:text-zinc-400">
                          Pending Approval
                        </div>
                        <div className="text-sm font-mono font-semibold text-amber-700 dark:text-amber-400 tabular-nums">
                          {pendingOrdersCount}
                        </div>
                      </div>
                      <div className="px-2.5 py-1.5 rounded-[4px] border border-slate-200/80 dark:border-zinc-800 bg-[#F8FAFC] dark:bg-[#09090B]/60">
                        <div className="text-[10px] uppercase tracking-wider text-slate-500 dark:text-zinc-400">
                          In Transit
                        </div>
                        <div className="text-sm font-mono font-semibold text-sky-700 dark:text-sky-400 tabular-nums">
                          {inTransitOrdersCount}
                        </div>
                      </div>
                      <div className="px-2.5 py-1.5 rounded-[4px] border border-slate-200/80 dark:border-zinc-800 bg-[#F8FAFC] dark:bg-[#09090B]/60">
                        <div className="text-[10px] uppercase tracking-wider text-slate-500 dark:text-zinc-400">
                          Committed ({reportingCurrency})
                        </div>
                        <div className="text-sm font-mono font-semibold text-slate-900 dark:text-zinc-100 tabular-nums truncate">
                          {committedVolumeReporting !== null
                            ? formatCurrency(committedVolumeReporting, reportingCurrency)
                            : "—"}
                        </div>
                      </div>
                    </div>

                    {pendingOrders.length > 0 && (
                      <div className="space-y-1">
                        <div className="flex items-center justify-between text-[10px] font-semibold uppercase tracking-wider text-slate-400 dark:text-zinc-500 px-1">
                          <span>Pending PO Approvals (Live Queue)</span>
                          <button
                            type="button"
                            onClick={() => goTo("/procurement/orders")}
                            className="text-[#002B5B] dark:text-[#38BDF8] hover:underline cursor-pointer"
                          >
                            View all {pendingOrdersCount} →
                          </button>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-1.5">
                          {pendingOrders.slice(0, 3).map((po) => (
                            <button
                              key={po.id}
                              type="button"
                              onClick={() => goTo(`/procurement/orders/${po.id}`)}
                              className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-[4px] border border-slate-200/80 dark:border-zinc-800 bg-white dark:bg-[#111113] hover:border-[#002B5B]/40 dark:hover:border-[#38BDF8]/40 text-left transition-colors cursor-pointer"
                            >
                              <div className="min-w-0">
                                <div className="text-[11.5px] font-mono font-semibold text-slate-900 dark:text-zinc-100 truncate">
                                  {po.numarComanda}
                                </div>
                                <div className="text-[10px] text-slate-500 dark:text-zinc-400 truncate">
                                  {po.depozit}
                                </div>
                              </div>
                              <div className="text-[11px] font-mono font-semibold text-slate-700 dark:text-zinc-200 shrink-0 tabular-nums">
                                {formatCurrency(po.valoareTotalaEstimata ?? 0, po.moneda || "RON")}
                              </div>
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {openDomain === "finance" && canReadInvoices && (
                  <div className="pt-3 border-t border-slate-100 dark:border-zinc-800/80 space-y-2.5">
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                      <div className="px-2.5 py-1.5 rounded-[4px] border border-slate-200/80 dark:border-zinc-800 bg-[#F8FAFC] dark:bg-[#09090B]/60">
                        <div className="text-[10px] uppercase tracking-wider text-slate-500 dark:text-zinc-400">
                          Due / Unmatched AP
                        </div>
                        <div className="text-sm font-mono font-semibold text-amber-700 dark:text-amber-400 tabular-nums">
                          {scadenteCount}
                        </div>
                      </div>
                      <div className="px-2.5 py-1.5 rounded-[4px] border border-slate-200/80 dark:border-zinc-800 bg-[#F8FAFC] dark:bg-[#09090B]/60">
                        <div className="text-[10px] uppercase tracking-wider text-slate-500 dark:text-zinc-400">
                          Blocked Vendor Hold
                        </div>
                        <div className="text-sm font-mono font-semibold text-rose-700 dark:text-rose-400 tabular-nums">
                          {blockedVendorInvoicesCount}
                        </div>
                      </div>
                      <div className="px-2.5 py-1.5 rounded-[4px] border border-slate-200/80 dark:border-zinc-800 bg-[#F8FAFC] dark:bg-[#09090B]/60">
                        <div className="text-[10px] uppercase tracking-wider text-slate-500 dark:text-zinc-400">
                          Due Exposure ({reportingCurrency})
                        </div>
                        <div className="text-sm font-mono font-semibold text-slate-900 dark:text-zinc-100 tabular-nums truncate">
                          {dueExposureReporting !== null
                            ? formatCurrency(dueExposureReporting, reportingCurrency)
                            : "—"}
                        </div>
                      </div>
                    </div>

                    {facturiScadente.length > 0 && (
                      <div className="space-y-1">
                        <div className="flex items-center justify-between text-[10px] font-semibold uppercase tracking-wider text-slate-400 dark:text-zinc-500 px-1">
                          <span>Due Supplier Invoices (3-Way Match Queue)</span>
                          <button
                            type="button"
                            onClick={() => goTo("/finance/invoices")}
                            className="text-[#002B5B] dark:text-[#38BDF8] hover:underline cursor-pointer"
                          >
                            Open AP ledger →
                          </button>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-1.5">
                          {facturiScadente.slice(0, 3).map((inv) => (
                            <button
                              key={inv.id}
                              type="button"
                              onClick={() =>
                                goTo(`/finance/reconciliation-3way?invoiceId=${inv.id}`)
                              }
                              className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-[4px] border border-slate-200/80 dark:border-zinc-800 bg-white dark:bg-[#111113] hover:border-[#002B5B]/40 dark:hover:border-[#38BDF8]/40 text-left transition-colors cursor-pointer"
                            >
                              <div className="min-w-0">
                                <div className="text-[11.5px] font-mono font-semibold text-slate-900 dark:text-zinc-100 truncate">
                                  {inv.serieSiNumar}
                                </div>
                                <div className="text-[10px] text-slate-500 dark:text-zinc-400 truncate">
                                  Due {inv.dataScadenta}
                                </div>
                              </div>
                              <div className="text-[11px] font-mono font-semibold text-slate-700 dark:text-zinc-200 shrink-0 tabular-nums">
                                {formatCurrency(
                                  inv.restDePlata ?? inv.valoareTotala ?? 0,
                                  inv.moneda || "RON"
                                )}
                              </div>
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {openDomain === "quality" && canReadNcrs && (
                  <div className="pt-3 border-t border-slate-100 dark:border-zinc-800/80 space-y-2.5">
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                      <div className="px-2.5 py-1.5 rounded-[4px] border border-slate-200/80 dark:border-zinc-800 bg-[#F8FAFC] dark:bg-[#09090B]/60">
                        <div className="text-[10px] uppercase tracking-wider text-slate-500 dark:text-zinc-400">
                          Total NCR-8D
                        </div>
                        <div className="text-sm font-mono font-semibold text-slate-900 dark:text-zinc-100 tabular-nums">
                          {ncrs.length}
                        </div>
                      </div>
                      <div className="px-2.5 py-1.5 rounded-[4px] border border-slate-200/80 dark:border-zinc-800 bg-[#F8FAFC] dark:bg-[#09090B]/60">
                        <div className="text-[10px] uppercase tracking-wider text-slate-500 dark:text-zinc-400">
                          Active / Open
                        </div>
                        <div className="text-sm font-mono font-semibold text-amber-700 dark:text-amber-400 tabular-nums">
                          {openNcrsCount}
                        </div>
                      </div>
                      <div className="px-2.5 py-1.5 rounded-[4px] border border-slate-200/80 dark:border-zinc-800 bg-[#F8FAFC] dark:bg-[#09090B]/60">
                        <div className="text-[10px] uppercase tracking-wider text-slate-500 dark:text-zinc-400">
                          Escalated
                        </div>
                        <div className="text-sm font-mono font-semibold text-rose-700 dark:text-rose-400 tabular-nums">
                          {escalatedNcrsCount}
                        </div>
                      </div>
                    </div>

                    {openNcrs.length > 0 && (
                      <div className="space-y-1">
                        <div className="flex items-center justify-between text-[10px] font-semibold uppercase tracking-wider text-slate-400 dark:text-zinc-500 px-1">
                          <span>Active NCR-8D Exceptions</span>
                          <button
                            type="button"
                            onClick={() => goTo("/quality/ncr")}
                            className="text-[#002B5B] dark:text-[#38BDF8] hover:underline cursor-pointer"
                          >
                            Open NCR log →
                          </button>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-1.5">
                          {openNcrs.slice(0, 3).map((ncr) => (
                            <button
                              key={ncr.idNcr}
                              type="button"
                              onClick={() => goTo("/quality/ncr")}
                              className="flex flex-col gap-0.5 px-2.5 py-1.5 rounded-[4px] border border-slate-200/80 dark:border-zinc-800 bg-white dark:bg-[#111113] hover:border-[#002B5B]/40 dark:hover:border-[#38BDF8]/40 text-left transition-colors cursor-pointer"
                            >
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-[11px] font-mono font-semibold text-slate-900 dark:text-zinc-100">
                                  {formatDisplayId(ncr.idNcr, { prefix: "NCR" })}
                                </span>
                                <span className="text-[9.5px] font-mono uppercase text-amber-700 dark:text-amber-400">
                                  {ncr.stareNcr}
                                </span>
                              </div>
                              <div className="text-[10.5px] text-slate-500 dark:text-zinc-400 truncate">
                                {ncr.cauzaRadacina || "Root cause pending analysis"}
                              </div>
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {(openDomain === "overview" || openDomain === "system") &&
                  fxSummaryPairs.length > 0 && (
                    <div className="pt-3 border-t border-slate-100 dark:border-zinc-800/80">
                      <div className="flex flex-wrap items-center justify-between gap-2 px-2.5 py-2 rounded-[4px] border border-slate-200/80 dark:border-zinc-800 bg-[#F8FAFC] dark:bg-[#09090B]/60">
                        <div className="flex items-center gap-2 text-[10.5px] font-mono text-slate-500 dark:text-zinc-400">
                          <span className="font-semibold text-slate-800 dark:text-zinc-200">
                            LIVE FX
                          </span>
                          <span>·</span>
                          <span>{fxSnapshot?.source || "BNR"}</span>
                          {fxSnapshot?.asOfDate && <span>({fxSnapshot.asOfDate})</span>}
                        </div>
                        <div className="flex flex-wrap items-center gap-3 font-mono text-[11px] text-slate-800 dark:text-zinc-200 tabular-nums">
                          {fxSummaryPairs.map((item) => (
                            <span key={item.pair}>
                              {item.pair} = <strong>{item.value}</strong>
                            </span>
                          ))}
                        </div>
                      </div>
                    </div>
                  )}
              </div>

              {/* Right Rail: Contextual Quick Actions + Recent History + Pinned Bookmarks */}
              <div className="p-4 lg:col-span-3 bg-[#F8FAFC]/70 dark:bg-[#09090B]/50 flex flex-col justify-between gap-4">
                <div className="space-y-4">
                  {/* Direct Workflow Actions */}
                  <div className="space-y-1.5">
                    <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 dark:text-zinc-500">
                      Quick Actions
                    </div>
                    <div className="space-y-1">
                      {canCreateOrder &&
                        (openDomain === "all" ||
                          openDomain === "overview" ||
                          openDomain === "procurement") && (
                          <button
                            type="button"
                            onClick={() => goTo("/procurement/orders/new")}
                            className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-[4px] border border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#111113] hover:border-[#002B5B]/40 dark:hover:border-[#38BDF8]/40 text-xs font-medium text-slate-800 dark:text-zinc-200 transition-colors cursor-pointer"
                          >
                            <span className="inline-flex items-center gap-1.5">
                              <Plus
                                className="h-3.5 w-3.5 text-[#002B5B] dark:text-[#38BDF8]"
                                strokeWidth={1.75}
                              />
                              <span>New Purchase Order</span>
                            </span>
                            <ArrowUpRight className="h-3 w-3 text-slate-400" strokeWidth={1.5} />
                          </button>
                        )}
                      {canReadInvoices &&
                        (openDomain === "all" ||
                          openDomain === "overview" ||
                          openDomain === "finance") && (
                          <button
                            type="button"
                            onClick={() => goTo("/finance/reconciliation-3way")}
                            className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-[4px] border border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#111113] hover:border-[#002B5B]/40 dark:hover:border-[#38BDF8]/40 text-xs font-medium text-slate-800 dark:text-zinc-200 transition-colors cursor-pointer"
                          >
                            <span className="inline-flex items-center gap-1.5">
                              <Scale
                                className="h-3.5 w-3.5 text-[#002B5B] dark:text-[#38BDF8]"
                                strokeWidth={1.75}
                              />
                              <span>Run 3-Way Match</span>
                            </span>
                            <ArrowUpRight className="h-3 w-3 text-slate-400" strokeWidth={1.5} />
                          </button>
                        )}
                      {canAccessModule(currentRole, "finance_payments") &&
                        (openDomain === "all" ||
                          openDomain === "overview" ||
                          openDomain === "finance") && (
                          <button
                            type="button"
                            onClick={() => goTo("/finance/payment-orders")}
                            className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-[4px] border border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#111113] hover:border-[#002B5B]/40 dark:hover:border-[#38BDF8]/40 text-xs font-medium text-slate-800 dark:text-zinc-200 transition-colors cursor-pointer"
                          >
                            <span className="inline-flex items-center gap-1.5">
                              <CreditCard
                                className="h-3.5 w-3.5 text-[#002B5B] dark:text-[#38BDF8]"
                                strokeWidth={1.75}
                              />
                              <span>Treasury &amp; Stripe</span>
                            </span>
                            <ArrowUpRight className="h-3 w-3 text-slate-400" strokeWidth={1.5} />
                          </button>
                        )}
                      {canAccessModule(currentRole, "quality_suppliers") &&
                        openDomain === "quality" && (
                          <button
                            type="button"
                            onClick={() => goTo("/quality/suppliers")}
                            className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-[4px] border border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#111113] hover:border-[#002B5B]/40 dark:hover:border-[#38BDF8]/40 text-xs font-medium text-slate-800 dark:text-zinc-200 transition-colors cursor-pointer"
                          >
                            <span className="inline-flex items-center gap-1.5">
                              <Users
                                className="h-3.5 w-3.5 text-[#002B5B] dark:text-[#38BDF8]"
                                strokeWidth={1.75}
                              />
                              <span>Register / Audit Supplier</span>
                            </span>
                            <ArrowUpRight className="h-3 w-3 text-slate-400" strokeWidth={1.5} />
                          </button>
                        )}
                      {openDomain === "system" && (
                        <button
                          type="button"
                          onClick={() => goTo("/system/help")}
                          className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-[4px] border border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#111113] hover:border-[#002B5B]/40 dark:hover:border-[#38BDF8]/40 text-xs font-medium text-slate-800 dark:text-zinc-200 transition-colors cursor-pointer"
                        >
                          <span className="inline-flex items-center gap-1.5">
                            <BookOpen
                              className="h-3.5 w-3.5 text-[#002B5B] dark:text-[#38BDF8]"
                              strokeWidth={1.75}
                            />
                            <span>Pipeline Diagrams &amp; Guide</span>
                          </span>
                          <ArrowUpRight className="h-3 w-3 text-slate-400" strokeWidth={1.5} />
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Recently Visited ERP Views (Real Navigation History) */}
                  {recentRoutes.length > 0 && (
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between text-[10px] font-semibold uppercase tracking-wider text-slate-400 dark:text-zinc-500">
                        <span className="inline-flex items-center gap-1">
                          <Clock className="h-3 w-3 text-slate-400" strokeWidth={1.75} />
                          <span>Recent ({recentRoutes.length})</span>
                        </span>
                      </div>
                      <div className="space-y-0.5">
                        {recentRoutes.slice(0, 4).map((entry) => (
                          <button
                            key={entry.path}
                            type="button"
                            onClick={() => goTo(entry.path)}
                            className="w-full flex items-center justify-between gap-2 px-2 py-1 rounded-[3px] hover:bg-slate-200/60 dark:hover:bg-zinc-800/70 text-[11.5px] text-slate-700 dark:text-zinc-300 transition-colors cursor-pointer"
                          >
                            <span className="truncate font-medium">{entry.label}</span>
                            <span className="font-mono text-[9.5px] text-slate-400 dark:text-zinc-500 shrink-0">
                              {entry.code}
                            </span>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Pinned Bookmarks with 1-Click Unpin */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-[10px] font-semibold uppercase tracking-wider text-slate-400 dark:text-zinc-500">
                      <span className="inline-flex items-center gap-1">
                        <Star className="h-3 w-3 text-amber-500" strokeWidth={1.75} />
                        <span>Pinned ({pins.length})</span>
                      </span>
                    </div>
                    {pins.length === 0 ? (
                      <p className="text-[11px] text-slate-400 dark:text-zinc-500 leading-relaxed">
                        Star any page in the breadcrumb bar to pin it here for 1-click access.
                      </p>
                    ) : (
                      <div className="space-y-0.5 max-h-28 overflow-y-auto">
                        {pins.slice(0, 5).map((pin) => (
                          <div
                            key={pin.id}
                            className="group flex items-center justify-between gap-1 px-2 py-1 rounded-[3px] hover:bg-slate-200/60 dark:hover:bg-zinc-800/70 text-[11.5px] text-slate-700 dark:text-zinc-300 transition-colors"
                          >
                            <button
                              type="button"
                              onClick={() => goTo(`${pin.path}${pin.search || ""}`)}
                              className="flex-1 text-left truncate font-medium cursor-pointer"
                            >
                              {pin.label}
                            </button>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                removePin(pin.id);
                              }}
                              title="Unpin bookmark"
                              aria-label={`Unpin ${pin.label}`}
                              className="opacity-0 group-hover:opacity-100 p-0.5 text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 transition-opacity cursor-pointer"
                            >
                              <X className="h-3 w-3" strokeWidth={1.75} />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* Enterprise Footer Strip with Live FX Telemetry */}
            <div className="border-t border-slate-100 dark:border-zinc-800/80 bg-[#F8FAFC] dark:bg-[#09090B]/70 px-4 py-1.5">
              <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-2 text-[10.5px] text-slate-500 dark:text-zinc-400">
                <div className="flex flex-wrap items-center gap-2.5 font-mono">
                  <span>ROLE: {getRoleCode(currentRole)}</span>
                  <span className="hidden sm:inline">·</span>
                  <span className="hidden sm:inline">CCY: {reportingCurrency}</span>
                  {fxSummaryPairs[0] && (
                    <>
                      <span className="hidden md:inline">·</span>
                      <span className="hidden md:inline tabular-nums">
                        {fxSummaryPairs[0].pair} = {fxSummaryPairs[0].value}
                      </span>
                    </>
                  )}
                  <span className="hidden lg:inline">·</span>
                  <span className="hidden lg:inline">⌘K Command · ↵ Jump · Esc Close</span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setOpenDomain(null);
                    toggleNavLayout();
                  }}
                  className="inline-flex items-center gap-1 hover:text-slate-900 dark:hover:text-zinc-100 font-medium cursor-pointer"
                >
                  <PanelLeft className="h-3 w-3" strokeWidth={1.5} />
                  <span>Switch to Sidebar Layout</span>
                </button>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
