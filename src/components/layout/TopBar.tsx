import React from "react";
import { useNavigate } from "react-router-dom";
import {
  Search,
  LogOut,
  Shield,
  ChevronDown,
  Menu,
  Sun,
  Moon,
  LayoutGrid,
  HelpCircle,
} from "lucide-react";
import { useUiStore } from "@/store/useUiStore";
import { authService } from "@/services/authService";
import { queryClient } from "@/lib/queryClient";
import { canPerformAction, getRoleCode, ROLE_OPTIONS } from "@/lib/rbac";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { DynamicBreadcrumbs } from "./DynamicBreadcrumbs";
import { SystemHealthBadge } from "./SystemHealthBadge";
import { CurrencySelectorButton } from "./CurrencySelectorButton";

function getMonogram(username: string): string {
  const clean = username.trim().replace(/[^a-zA-Z0-9 ]/g, "");
  if (!clean) return "ER";
  const parts = clean.split(/\s+/);
  if (parts.length >= 2) {
    return (parts[0][0] + parts[1][0]).toUpperCase();
  }
  return clean.slice(0, 2).toUpperCase();
}

export function TopBar() {
  const navigate = useNavigate();
  const {
    setCommandPaletteOpen,
    tableDensity,
    setTableDensity,
    setMobileNavOpen,
    theme,
    toggleTheme,
    toggleNavLayout,
    pushToast,
  } = useUiStore();

  const currentRole = authService.getCurrentRole();
  const currentUsername = authService.getCurrentUsername();
  const monogram = getMonogram(currentUsername);
  const canImpersonate = canPerformAction(currentRole, "admin:impersonate");

  const handleRoleSwitch = async (role: string) => {
    try {
      await authService.impersonateRole(role);
      queryClient.clear();
      window.location.reload();
    } catch (err) {
      console.error("[RBAC] Role impersonation rejected by backend:", err);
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

  return (
    <header className="sticky top-0 z-20 w-full h-11 border-b border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#111113] shrink-0">
      <div className="flex h-full items-center justify-between px-3 sm:px-4 gap-2">
        {/* Left: Mobile Drawer Toggle + Hierarchical Breadcrumbs */}
        <div className="flex items-center gap-2 min-w-0 flex-1">
          <button
            type="button"
            onClick={() => setMobileNavOpen(true)}
            aria-label="Open navigation menu"
            className="lg:hidden inline-flex items-center justify-center h-7 w-7 rounded-[4px] border border-slate-200 dark:border-zinc-800 text-slate-600 dark:text-zinc-300 hover:bg-[#F1F5F9] dark:hover:bg-[#18181B]"
          >
            <Menu className="h-3.5 w-3.5" strokeWidth={1.5} />
          </button>

          <DynamicBreadcrumbs />
        </div>

        {/* Right: Global Command Trigger, API Status, Density, Theme, RBAC Context, User Menu */}
        <div className="flex items-center gap-1.5 shrink-0">
          <SystemHealthBadge />
          {/* Command Palette Trigger */}
          <button
            type="button"
            onClick={() => setCommandPaletteOpen(true)}
            className="hidden md:inline-flex items-center justify-between gap-3 h-7 px-2 text-xs text-slate-500 dark:text-zinc-400 bg-[#F8FAFC] dark:bg-[#09090B] border border-slate-200 dark:border-zinc-800 rounded-[4px] hover:border-slate-300 dark:hover:border-zinc-700 transition-colors duration-100 cursor-pointer"
          >
            <span className="flex items-center gap-1.5">
              <Search className="h-3 w-3 text-slate-400 dark:text-zinc-500" strokeWidth={1.5} />
              <span>Command</span>
            </span>
            <kbd className="font-mono text-[10px] font-medium text-slate-500 dark:text-zinc-400 bg-white dark:bg-[#111113] border border-slate-200 dark:border-zinc-800 rounded-[2px] px-1">
              ⌘K
            </kbd>
          </button>

          {/* Navigation Layout Switcher (Sidebar <-> Mega-Menu) */}
          <button
            type="button"
            onClick={toggleNavLayout}
            className="hidden sm:inline-flex items-center gap-1 h-7 px-2 text-[11px] font-medium rounded-[4px] border border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#111113] text-slate-600 dark:text-zinc-300 hover:bg-[#F1F5F9] dark:hover:bg-[#18181B] transition-colors duration-100 cursor-pointer"
            title="Switch to Mega-Menu navigation"
          >
            <LayoutGrid className="h-3 w-3 text-[#002B5B] dark:text-[#38BDF8]" strokeWidth={1.5} />
            <span>Mega</span>
          </button>

          {/* Live BNR/ECB Reporting Currency Switcher */}
          <CurrencySelectorButton />

          {/* Density Toggle */}
          <button
            type="button"
            onClick={() => setTableDensity(tableDensity === "compact" ? "normal" : "compact")}
            className="hidden sm:inline-flex items-center gap-1 h-7 px-2 text-[11px] font-medium rounded-[4px] border border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#111113] text-slate-600 dark:text-zinc-400 hover:bg-[#F1F5F9] dark:hover:bg-[#18181B] transition-colors duration-100 cursor-pointer"
            title="Toggle grid density"
          >
            <span>Grid:</span>
            <span className="font-mono font-semibold text-slate-900 dark:text-zinc-100 uppercase">
              {tableDensity === "compact" ? "Dense" : "Std"}
            </span>
          </button>

          {/* ERP Workflow & Help Guide */}
          <button
            type="button"
            onClick={() => navigate("/system/help")}
            aria-label="ERP Workflow & Help Guide"
            title="ERP Workflow Diagrams, Status Dictionary & Rules"
            className="inline-flex items-center justify-center h-7 w-7 rounded-[4px] border border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#111113] text-slate-600 dark:text-zinc-300 hover:bg-[#F1F5F9] dark:hover:bg-[#18181B] hover:text-[#002B5B] dark:hover:text-[#38BDF8] transition-colors duration-100 cursor-pointer"
          >
            <HelpCircle className="h-3.5 w-3.5" strokeWidth={1.6} />
          </button>

          {/* Theme Toggle (Light / Dark) */}
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
            title={theme === "dark" ? "Light mode" : "Dark mode"}
            className="inline-flex items-center justify-center h-7 w-7 rounded-[4px] border border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#111113] text-slate-600 dark:text-zinc-300 hover:bg-[#F1F5F9] dark:hover:bg-[#18181B] transition-colors duration-100 cursor-pointer"
          >
            {theme === "dark" ? (
              <Sun className="h-3.5 w-3.5" strokeWidth={1.5} />
            ) : (
              <Moon className="h-3.5 w-3.5" strokeWidth={1.5} />
            )}
          </button>

          {/* RBAC Role Switcher (Strictly rendered ONLY for ROLE_ADMIN) */}
          {canImpersonate ? (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  className="inline-flex items-center gap-1.5 h-7 px-2 text-[11px] font-medium rounded-[4px] border border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#111113] text-slate-800 dark:text-zinc-200 hover:bg-[#F1F5F9] dark:hover:bg-[#18181B] transition-colors duration-100 cursor-pointer"
                >
                  <Shield className="h-3 w-3 text-[#002B5B] dark:text-sky-400" strokeWidth={1.5} />
                  <span className="hidden sm:inline font-mono max-w-[110px] truncate">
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
                    onClick={() => handleRoleSwitch(r.role)}
                    className={`text-xs py-1 cursor-pointer ${
                      currentRole === r.role
                        ? "font-semibold bg-[#002B5B]/10 text-[#002B5B] dark:bg-[#002B5B]/40 dark:text-sky-300"
                        : "text-slate-700 dark:text-zinc-300"
                    }`}
                  >
                    <div className="flex items-center justify-between w-full">
                      <span>{r.label}</span>
                      {currentRole === r.role && (
                        <span className="h-1.5 w-1.5 rounded-full bg-[#002B5B] dark:bg-sky-400" />
                      )}
                    </div>
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
          ) : (
            <span className="hidden sm:inline-flex items-center gap-1.5 h-7 px-2 text-[11px] font-mono font-medium rounded-[4px] border border-slate-200 dark:border-zinc-800 bg-[#F8FAFC] dark:bg-[#09090B] text-slate-700 dark:text-zinc-300">
              <Shield className="h-3 w-3 text-[#002B5B] dark:text-sky-400" strokeWidth={1.5} />
              <span>{getRoleCode(currentRole)}</span>
            </span>
          )}

          {/* Compact 2-Letter Monogram User Menu */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                type="button"
                className="flex items-center gap-1.5 h-7 pl-0.5 pr-1.5 rounded-[4px] border border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#111113] hover:bg-[#F1F5F9] dark:hover:bg-[#18181B] transition-colors duration-100 cursor-pointer"
              >
                <span className="h-6 w-6 rounded-[2px] bg-[#002B5B] text-white flex items-center justify-center font-mono font-semibold text-[11px] leading-none">
                  {monogram}
                </span>
                <span className="hidden md:inline text-xs font-medium text-slate-800 dark:text-zinc-200 max-w-[90px] truncate">
                  {currentUsername}
                </span>
                <ChevronDown className="h-3 w-3 opacity-50" strokeWidth={1.5} />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-52 p-1">
              <div className="px-2 py-1.5">
                <div className="text-xs font-semibold text-slate-900 dark:text-zinc-100">
                  {currentUsername}
                </div>
                <div className="text-[11px] text-slate-500 dark:text-zinc-400 font-mono mt-0.5">
                  {currentRole}
                </div>
              </div>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                onClick={handleLogout}
                className="text-xs text-rose-600 dark:text-rose-400 gap-2 cursor-pointer font-medium"
              >
                <LogOut className="h-3.5 w-3.5" strokeWidth={1.5} />
                <span>Sign Out</span>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
    </header>
  );
}
