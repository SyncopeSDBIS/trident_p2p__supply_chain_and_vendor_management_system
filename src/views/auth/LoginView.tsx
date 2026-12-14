import React, { useEffect, useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { loginSchema, LoginFormData } from "@/models/auth.models";
import { ProblemDetail } from "@/models/problem-detail.models";
import { useAuthController } from "@/controllers/useAuthController";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Alert } from "@/components/ui/alert";
import { BrandLogo } from "@/components/brand/BrandLogo";
import { LoginSupplyChainMotion } from "@/components/brand/LoginSupplyChainMotion";
import { useUiStore } from "@/store/useUiStore";
import { useTabManager } from "@/hooks/useTabManager";
import { Eye, EyeOff, Loader2, Moon, ShieldCheck, Sun } from "lucide-react";
import { cn } from "@/lib/utils";

function resolveLoginError(problem: ProblemDetail): { title: string; message: string } {
  const status = problem.status;
  if (!status || status === 0) {
    return {
      title: "Network Error",
      message: "Network error — backend unavailable. Verify API server connectivity.",
    };
  }
  if (status === 401) {
    return {
      title: "Invalid Credentials",
      message: problem.detail || "The username or password you entered is incorrect.",
    };
  }
  if (status === 403) {
    return {
      title: "Account Disabled",
      message: problem.detail || "This account is disabled or lacks authorization to sign in.",
    };
  }
  if (status === 423) {
    return {
      title: "Account Temporarily Locked",
      message:
        problem.detail ||
        "This account is temporarily locked due to repeated failed login attempts. Try again later.",
    };
  }
  return {
    title: problem.title || `Authentication Error (${status})`,
    message: problem.detail || problem.error || "Unable to complete authentication.",
  };
}

export function LoginView() {
  const { login, isLoggingIn, errorProblem } = useAuthController();
  const { theme, toggleTheme } = useUiStore();
  const { setPageTitle, setBadgeCount, setHasUnsavedChanges, setOverrideTitle } = useTabManager();

  const [showPassword, setShowPassword] = useState(false);
  const [keepSignedIn, setKeepSignedIn] = useState(true);

  useEffect(() => {
    setPageTitle("Autentificare");
    setOverrideTitle(null);
    setBadgeCount(0);
    setHasUnsavedChanges(false);
  }, [setPageTitle, setOverrideTitle, setBadgeCount, setHasUnsavedChanges]);

  const envLabel = (import.meta.env.MODE || "production").toUpperCase();
  const connectionInfo = useMemo(() => {
    if (typeof window === "undefined") return { label: "LOCALHOST", secure: false };
    const { protocol, hostname } = window.location;
    if (protocol === "https:") return { label: "HTTPS", secure: true };
    if (hostname === "localhost" || hostname === "127.0.0.1") {
      return { label: "LOCALHOST", secure: true };
    }
    return { label: "HTTP", secure: false };
  }, []);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginFormData>({
    resolver: zodResolver(loginSchema),
    defaultValues: { username: "", password: "" },
  });

  const onSubmit = (data: LoginFormData) => {
    if (isLoggingIn) return;
    login({ ...data, keepSignedIn });
  };

  const formattedError = errorProblem ? resolveLoginError(errorProblem) : null;

  return (
    <div className="min-h-screen grid lg:grid-cols-2 bg-white dark:bg-[#09090B]">
      {/* Left Brand Stage — Adaptive White (Light) / Black (Dark) Studio + Looping Supply Chain Motion */}
      <div className="hidden lg:flex items-center justify-center relative overflow-hidden bg-[#F8FAFC] dark:bg-[#09090B] border-r border-slate-200/80 dark:border-zinc-800/80 transition-colors duration-300">
        <LoginSupplyChainMotion subtitle="SUPPLY CHAIN ERP" />
      </div>

      {/* Right Enterprise Sign-In Panel */}
      <div className="flex flex-col justify-between p-6 sm:p-10 bg-white dark:bg-[#09090B]">
        {/* Top Row: Mobile Logo + Theme Switcher */}
        <div className="flex items-center justify-between">
          <div className="lg:hidden">
            <BrandLogo size="md" subtitle="SUPPLY CHAIN ERP" />
          </div>
          <div className="hidden lg:block" />

          <button
            type="button"
            onClick={toggleTheme}
            aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
            className="inline-flex items-center justify-center h-8 w-8 rounded-[4px] border border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#111113] text-slate-500 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-zinc-100 hover:bg-slate-50 dark:hover:bg-zinc-900 transition-colors cursor-pointer"
          >
            {theme === "dark" ? (
              <Sun className="h-4 w-4" strokeWidth={1.5} />
            ) : (
              <Moon className="h-4 w-4" strokeWidth={1.5} />
            )}
          </button>
        </div>

        {/* Center Enterprise Form */}
        <div className="w-full max-w-[360px] mx-auto my-auto py-8">
          <div className="mb-6">
            <h1 className="text-xl font-semibold tracking-tight text-slate-900 dark:text-zinc-100">
              Sign in
            </h1>
            <p className="mt-1.5 text-xs text-slate-500 dark:text-zinc-400 leading-relaxed">
              Enter your corporate credentials to access operations and audit telemetry.
            </p>
          </div>

          {formattedError && (
            <Alert variant="destructive" title={formattedError.title} className="mb-4">
              {formattedError.message}
            </Alert>
          )}

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div className="space-y-1.5">
              <label
                htmlFor="username"
                className="block text-xs font-medium text-slate-700 dark:text-zinc-300"
              >
                Username
              </label>
              <Input
                id="username"
                autoComplete="username"
                disabled={isLoggingIn}
                {...register("username")}
                placeholder="Enter username"
                error={errors.username?.message}
                className="h-9 bg-white dark:bg-[#111113] border-slate-200 dark:border-zinc-800 text-slate-900 dark:text-zinc-100"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="password"
                className="block text-xs font-medium text-slate-700 dark:text-zinc-300"
              >
                Password
              </label>
              <div className="relative">
                <Input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  disabled={isLoggingIn}
                  {...register("password")}
                  placeholder="Enter password"
                  error={errors.password?.message}
                  className="h-9 pr-9 bg-white dark:bg-[#111113] border-slate-200 dark:border-zinc-800 text-slate-900 dark:text-zinc-100"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  disabled={isLoggingIn}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute right-2.5 top-2.5 text-slate-400 hover:text-slate-700 dark:text-zinc-500 dark:hover:text-zinc-200 cursor-pointer"
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" strokeWidth={1.5} />
                  ) : (
                    <Eye className="h-4 w-4" strokeWidth={1.5} />
                  )}
                </button>
              </div>
            </div>

            <div className="pt-0.5">
              <label className="inline-flex items-center gap-2 text-xs text-slate-600 dark:text-zinc-400 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={keepSignedIn}
                  disabled={isLoggingIn}
                  onChange={(e) => setKeepSignedIn(e.target.checked)}
                  className="h-3.5 w-3.5 rounded-[3px] border-slate-300 dark:border-zinc-700 accent-[#002B5B] dark:accent-[#38BDF8] cursor-pointer"
                />
                <span>Keep me signed in</span>
              </label>
            </div>

            <Button type="submit" disabled={isLoggingIn} className="w-full h-9 mt-2 gap-2">
              {isLoggingIn ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" strokeWidth={2} />
                  <span>Authenticating...</span>
                </>
              ) : (
                <span>Sign in</span>
              )}
            </Button>
          </form>
        </div>

        {/* Real Enterprise Footer: Copyright + Vite ENV + Connection Protocol */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-4 border-t border-slate-100 dark:border-zinc-900 text-[11px] text-slate-400 dark:text-zinc-500">
          <span>© {new Date().getFullYear()} Trident</span>

          <div className="flex items-center gap-3 font-mono text-[10.5px]">
            <span>ENV: {envLabel}</span>
            <span className="inline-flex items-center gap-1">
              <ShieldCheck
                className={cn(
                  "h-3 w-3",
                  connectionInfo.secure
                    ? "text-emerald-600 dark:text-emerald-400"
                    : "text-amber-500"
                )}
                strokeWidth={1.75}
              />
              <span>{connectionInfo.label}</span>
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
