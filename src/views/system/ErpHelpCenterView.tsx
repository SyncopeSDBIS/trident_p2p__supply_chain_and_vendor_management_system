import React, { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { metadataService, PipelineDefinitionDTO } from "@/services/metadataService";
import { useMetadataDictionary } from "@/hooks/useMetadataDictionary";
import { useSetBreadcrumbMeta } from "@/context/BreadcrumbContext";
import { authService } from "@/services/authService";
import { MODULE_ROLES, ROLE_OPTIONS, normalizeRole, AppModule } from "@/lib/rbac";
import { StatusBadge } from "@/components/domain/StatusBadge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Alert } from "@/components/ui/alert";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  ArrowRight,
  BookOpen,
  Check,
  ExternalLink,
  GitBranch,
  Lock,
  RefreshCw,
  Search,
  Shield,
  Sparkles,
} from "lucide-react";
import { cn } from "@/lib/utils";

const SEVERITY_NODE_STYLES: Record<string, string> = {
  success:
    "border-emerald-500/35 bg-emerald-50/70 dark:bg-emerald-500/[0.08] text-emerald-900 dark:text-emerald-200",
  warning:
    "border-amber-500/35 bg-amber-50/70 dark:bg-amber-500/[0.08] text-amber-900 dark:text-amber-200",
  destructive:
    "border-rose-500/35 bg-rose-50/70 dark:bg-rose-500/[0.08] text-rose-900 dark:text-rose-200",
  info: "border-sky-500/35 bg-sky-50/70 dark:bg-sky-500/[0.08] text-[#002B5B] dark:text-sky-200",
  secondary:
    "border-slate-300 dark:border-zinc-700 bg-slate-100/80 dark:bg-zinc-800/70 text-slate-800 dark:text-zinc-200",
};

const SEVERITY_DOT_STYLES: Record<string, string> = {
  success: "bg-emerald-500",
  warning: "bg-amber-500",
  destructive: "bg-rose-500",
  info: "bg-sky-500",
  secondary: "bg-slate-400 dark:bg-zinc-500",
};

export function ErpHelpCenterView() {
  const navigate = useNavigate();
  const currentRole = normalizeRole(authService.getCurrentRole());
  const { statuses, getStatusMeta } = useMetadataDictionary();

  const {
    data: telemetry,
    isLoading,
    isFetching,
    error,
    refetch,
  } = useQuery({
    queryKey: ["metadata", "workflows"],
    queryFn: () => metadataService.getWorkflowsTelemetry(),
    staleTime: 1000 * 30,
  });

  const pipelines = telemetry?.pipelines ?? [];
  const governanceRules = telemetry?.governanceRules ?? [];
  const liveCounts = telemetry?.liveCounts ?? {};

  const [activePipelineId, setActivePipelineId] = useState<string>("purchase-orders");
  const [selectedStateCode, setSelectedStateCode] = useState<string | null>(null);
  const [dictSearch, setDictSearch] = useState("");
  const [dictCategory, setDictCategory] = useState<string>("ALL");

  const activePipeline: PipelineDefinitionDTO | undefined = useMemo(
    () => pipelines.find((p) => p.id === activePipelineId) ?? pipelines[0],
    [pipelines, activePipelineId]
  );

  const activeStateCode = useMemo(() => {
    if (!activePipeline) return null;
    const allInPipeline = [...activePipeline.happyPath, ...activePipeline.exceptionStates];
    if (selectedStateCode && allInPipeline.includes(selectedStateCode)) {
      return selectedStateCode;
    }
    return activePipeline.happyPath[0] ?? null;
  }, [activePipeline, selectedStateCode]);

  const activeStateMeta = getStatusMeta(activeStateCode);
  const pipelineCounts = activePipeline ? (liveCounts[activePipeline.id] ?? {}) : {};

  const totalLiveRecords = useMemo(() => {
    return Object.values(liveCounts).reduce(
      (sum, bucket) => sum + Object.values(bucket).reduce((a, b) => a + b, 0),
      0
    );
  }, [liveCounts]);

  useSetBreadcrumbMeta(
    {
      statusBadge: telemetry
        ? {
            label: `${pipelines.length} pipelines • ${totalLiveRecords} live records`,
            variant: "info",
            title: "Backend-Driven Living Documentation",
            category: "ERP Architecture Guide",
            description: `Automatically synced from backend Java domain enums (v${telemetry.version}) and live PostgreSQL state aggregations.`,
            actionHint:
              "Click any state node in a pipeline diagram to inspect its business definition, transitions, and jump directly to those records.",
          }
        : undefined,
    },
    [telemetry, pipelines.length, totalLiveRecords]
  );

  // Deduplicated unique status definitions for the Status Dictionary tab
  const allUniqueStatuses = useMemo(() => {
    if (!statuses) return [];
    const seen = new Set<string>();
    return Object.values(statuses).filter((s) => {
      if (seen.has(s.code)) return false;
      seen.add(s.code);
      return true;
    });
  }, [statuses]);

  const categories = useMemo(() => {
    const set = new Set<string>();
    allUniqueStatuses.forEach((s) => set.add(s.category));
    return ["ALL", ...Array.from(set).sort()];
  }, [allUniqueStatuses]);

  const filteredDictionary = useMemo(() => {
    const q = dictSearch.trim().toLowerCase();
    return allUniqueStatuses.filter((s) => {
      if (dictCategory !== "ALL" && s.category !== dictCategory) return false;
      if (!q) return true;
      return (
        s.code.toLowerCase().includes(q) ||
        s.label.toLowerCase().includes(q) ||
        s.category.toLowerCase().includes(q) ||
        s.description.toLowerCase().includes(q) ||
        s.nextAction.toLowerCase().includes(q)
      );
    });
  }, [allUniqueStatuses, dictCategory, dictSearch]);

  const moduleEntries = useMemo(
    () => Object.entries(MODULE_ROLES) as Array<[AppModule, readonly string[]]>,
    []
  );

  const handleOpenInModule = (pipeline: PipelineDefinitionDTO, stateCode?: string | null) => {
    const resolvedRoute =
      pipeline.route === "/finance/payments" ? "/finance/payment-orders" : pipeline.route;
    if (pipeline.filterParam && stateCode) {
      navigate(`${resolvedRoute}?${pipeline.filterParam}=${encodeURIComponent(stateCode)}`);
    } else {
      navigate(resolvedRoute);
    }
  };

  return (
    <div className="space-y-4">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <h1 className="text-base font-semibold tracking-tight text-slate-900 dark:text-zinc-100">
            ERP Workflow &amp; Reference Guide
          </h1>
          <p className="text-xs text-slate-500 dark:text-zinc-400">
            Auto-updated living documentation powered by backend Java domain enums, live PostgreSQL
            state counts, and RBAC policy
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {telemetry?.generatedAt && (
            <span className="hidden md:inline text-[11px] font-mono text-slate-500 dark:text-zinc-400 tabular-nums">
              Synced {new Date(telemetry.generatedAt).toLocaleTimeString()}
            </span>
          )}
          <Button
            size="sm"
            variant="outline"
            onClick={() => void refetch()}
            disabled={isFetching}
            className="gap-1.5"
          >
            <RefreshCw
              className={cn("h-3.5 w-3.5", isFetching && "animate-spin")}
              strokeWidth={1.5}
            />
            <span>Refresh Live Counts</span>
          </Button>
        </div>
      </div>

      {error && (
        <Alert variant="destructive" title="Metadata API Unavailable">
          Unable to load live workflow definitions from /api/v1/metadata/workflows.
        </Alert>
      )}

      <Tabs defaultValue="pipelines" className="space-y-3">
        <TabsList>
          <TabsTrigger value="pipelines" className="gap-1.5">
            <GitBranch className="h-3.5 w-3.5" strokeWidth={1.5} />
            <span>Pipeline Diagrams ({pipelines.length})</span>
          </TabsTrigger>
          <TabsTrigger value="dictionary" className="gap-1.5">
            <BookOpen className="h-3.5 w-3.5" strokeWidth={1.5} />
            <span>Status Dictionary ({allUniqueStatuses.length})</span>
          </TabsTrigger>
          <TabsTrigger value="governance" className="gap-1.5">
            <Shield className="h-3.5 w-3.5" strokeWidth={1.5} />
            <span>Governance &amp; RBAC</span>
          </TabsTrigger>
        </TabsList>

        {/* ============================================================
            TAB 1: INTERACTIVE PIPELINE DIAGRAMS + LIVE DB COUNTS
            ============================================================ */}
        <TabsContent value="pipelines" className="space-y-3">
          {isLoading ? (
            <div className="space-y-2">
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-56 w-full" />
            </div>
          ) : activePipeline ? (
            <>
              {/* Pipeline Selector Bar */}
              <div className="flex flex-wrap items-center gap-1.5">
                {pipelines.map((p) => {
                  const counts = liveCounts[p.id] ?? {};
                  const total = Object.values(counts).reduce((a, b) => a + b, 0);
                  const active = p.id === activePipeline.id;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => {
                        setActivePipelineId(p.id);
                        setSelectedStateCode(p.happyPath[0] ?? null);
                      }}
                      className={cn(
                        "inline-flex items-center gap-2 px-2.5 py-1.5 rounded-[4px] border text-xs font-medium transition-colors cursor-pointer",
                        active
                          ? "bg-[#002B5B] text-white border-[#002B5B] dark:bg-[#0A4D96] dark:border-[#38BDF8]/40"
                          : "bg-white dark:bg-[#111113] text-slate-700 dark:text-zinc-300 border-slate-200 dark:border-zinc-800 hover:bg-slate-50 dark:hover:bg-zinc-900"
                      )}
                    >
                      <span>{p.name}</span>
                      <span
                        className={cn(
                          "px-1.5 py-0.5 rounded-[3px] font-mono text-[10px] tabular-nums",
                          active
                            ? "bg-white/15 text-white"
                            : "bg-slate-100 dark:bg-zinc-800 text-slate-500 dark:text-zinc-400"
                        )}
                      >
                        {total}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Interactive Pipeline Canvas */}
              <div className="bg-white dark:bg-[#111113] border border-slate-200 dark:border-zinc-800 rounded-[4px] p-4 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2 border-b border-slate-100 dark:border-zinc-800 pb-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] font-mono font-semibold uppercase tracking-wider px-1.5 py-0.5 rounded-[3px] bg-slate-100 dark:bg-zinc-800 text-slate-600 dark:text-zinc-300">
                        {activePipeline.domain}
                      </span>
                      <h2 className="text-sm font-semibold text-slate-900 dark:text-zinc-100">
                        {activePipeline.name}
                      </h2>
                    </div>
                    <p className="text-xs text-slate-500 dark:text-zinc-400 mt-1 max-w-3xl">
                      {activePipeline.summary}
                    </p>
                  </div>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => handleOpenInModule(activePipeline)}
                    className="gap-1.5 shrink-0"
                  >
                    <span>Open Module</span>
                    <ExternalLink className="h-3 w-3" strokeWidth={1.5} />
                  </Button>
                </div>

                {/* Happy-Path Primary Flow */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-[10.5px] font-mono uppercase tracking-wider text-slate-500 dark:text-zinc-400">
                    <span>Primary Happy-Path Flow (Click any node to inspect)</span>
                    <span>Live DB Count</span>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 p-3 rounded-[4px] bg-[#F8FAFC] dark:bg-[#09090B] border border-slate-200/80 dark:border-zinc-800">
                    {activePipeline.happyPath.map((code, idx) => {
                      const meta = getStatusMeta(code);
                      const count = pipelineCounts[code] ?? 0;
                      const isSelected = activeStateCode === code;
                      const sev = meta?.severity ?? "secondary";
                      return (
                        <React.Fragment key={code}>
                          <button
                            type="button"
                            onClick={() => setSelectedStateCode(code)}
                            className={cn(
                              "flex flex-col items-start px-3 py-2 rounded-[4px] border text-left transition-all cursor-pointer min-w-[126px]",
                              SEVERITY_NODE_STYLES[sev] ?? SEVERITY_NODE_STYLES.secondary,
                              isSelected
                                ? "ring-2 ring-[#002B5B] dark:ring-[#38BDF8] shadow-sm"
                                : "hover:brightness-95 dark:hover:brightness-110"
                            )}
                          >
                            <div className="flex items-center justify-between gap-2 w-full">
                              <span className="inline-flex items-center gap-1.5 text-xs font-semibold">
                                <span
                                  className={cn(
                                    "h-2 w-2 rounded-full shrink-0",
                                    SEVERITY_DOT_STYLES[sev] ?? SEVERITY_DOT_STYLES.secondary
                                  )}
                                />
                                <span>{meta?.label ?? code}</span>
                              </span>
                              {meta?.immutable && (
                                <Lock className="h-3 w-3 opacity-60 shrink-0" strokeWidth={1.75} />
                              )}
                            </div>
                            <div className="flex items-center justify-between gap-2 w-full mt-1">
                              <span className="text-[10px] font-mono opacity-70">{code}</span>
                              <span className="text-[10.5px] font-mono font-semibold tabular-nums px-1.5 py-px rounded-[2px] bg-white/70 dark:bg-black/30">
                                {count}
                              </span>
                            </div>
                          </button>
                          {idx < activePipeline.happyPath.length - 1 && (
                            <ArrowRight
                              className="h-4 w-4 text-slate-400 dark:text-zinc-600 shrink-0"
                              strokeWidth={1.75}
                            />
                          )}
                        </React.Fragment>
                      );
                    })}
                  </div>
                </div>

                {/* Exception & Escape-Hatch States */}
                {activePipeline.exceptionStates.length > 0 && (
                  <div className="space-y-2">
                    <div className="text-[10.5px] font-mono uppercase tracking-wider text-slate-500 dark:text-zinc-400">
                      Exception, Dispute, Reversal &amp; Terminal Branches
                    </div>
                    <div className="flex flex-wrap items-center gap-2 p-3 rounded-[4px] bg-slate-50/60 dark:bg-zinc-900/40 border border-dashed border-slate-300 dark:border-zinc-700">
                      {activePipeline.exceptionStates.map((code) => {
                        const meta = getStatusMeta(code);
                        const count = pipelineCounts[code] ?? 0;
                        const isSelected = activeStateCode === code;
                        const sev = meta?.severity ?? "destructive";
                        return (
                          <button
                            key={code}
                            type="button"
                            onClick={() => setSelectedStateCode(code)}
                            className={cn(
                              "flex flex-col items-start px-3 py-2 rounded-[4px] border text-left transition-all cursor-pointer min-w-[132px]",
                              SEVERITY_NODE_STYLES[sev] ?? SEVERITY_NODE_STYLES.destructive,
                              isSelected
                                ? "ring-2 ring-[#002B5B] dark:ring-[#38BDF8] shadow-sm"
                                : "hover:brightness-95 dark:hover:brightness-110"
                            )}
                          >
                            <div className="flex items-center justify-between gap-2 w-full">
                              <span className="inline-flex items-center gap-1.5 text-xs font-semibold">
                                <span
                                  className={cn(
                                    "h-2 w-2 rounded-full shrink-0",
                                    SEVERITY_DOT_STYLES[sev] ?? SEVERITY_DOT_STYLES.destructive
                                  )}
                                />
                                <span>{meta?.label ?? code}</span>
                              </span>
                              {meta?.immutable && (
                                <Lock className="h-3 w-3 opacity-60 shrink-0" strokeWidth={1.75} />
                              )}
                            </div>
                            <div className="flex items-center justify-between gap-2 w-full mt-1">
                              <span className="text-[10px] font-mono opacity-70">{code}</span>
                              <span className="text-[10.5px] font-mono font-semibold tabular-nums px-1.5 py-px rounded-[2px] bg-white/70 dark:bg-black/30">
                                {count}
                              </span>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Selected Node Inspector + Transitions Table */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 pt-1">
                  {/* Selected Node Inspector */}
                  {activeStateCode && (
                    <div className="lg:col-span-5 rounded-[4px] border border-slate-200 dark:border-zinc-800 bg-[#F8FAFC] dark:bg-[#09090B] p-3 space-y-2.5">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="text-[10px] font-mono uppercase tracking-wider text-slate-400 dark:text-zinc-500">
                            Selected State Inspector
                          </div>
                          <div className="flex items-center gap-2 mt-1">
                            <StatusBadge status={activeStateCode} hideInfo />
                            <span className="text-[11px] font-mono text-slate-500 dark:text-zinc-400">
                              {activeStateCode}
                            </span>
                            {activeStateMeta?.immutable && (
                              <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-[3px] text-[9.5px] font-mono uppercase bg-slate-200/80 dark:bg-zinc-800 text-slate-700 dark:text-zinc-300">
                                <Lock className="h-2.5 w-2.5" strokeWidth={2} />
                                Immutable
                              </span>
                            )}
                          </div>
                        </div>
                        <div className="text-right">
                          <div className="text-lg font-mono font-bold text-slate-900 dark:text-zinc-100 tabular-nums leading-none">
                            {pipelineCounts[activeStateCode] ?? 0}
                          </div>
                          <div className="text-[10px] text-slate-500 dark:text-zinc-400">
                            live records
                          </div>
                        </div>
                      </div>

                      <div className="space-y-1">
                        <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-500 dark:text-zinc-400">
                          Business Meaning
                        </div>
                        <p className="text-xs text-slate-700 dark:text-zinc-300 leading-relaxed">
                          {activeStateMeta?.description || "Domain workflow state."}
                        </p>
                      </div>

                      {activeStateMeta?.nextAction && (
                        <div className="space-y-1">
                          <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-500 dark:text-zinc-400">
                            Next Action / Policy
                          </div>
                          <p className="text-xs text-slate-700 dark:text-zinc-300 leading-relaxed">
                            {activeStateMeta.nextAction}
                          </p>
                        </div>
                      )}

                      <div className="pt-1">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleOpenInModule(activePipeline, activeStateCode)}
                          className="w-full gap-1.5"
                        >
                          <span>
                            {activePipeline.filterParam
                              ? `View ${activeStateMeta?.label ?? activeStateCode} Records`
                              : `Open ${activePipeline.name}`}
                          </span>
                          <ExternalLink className="h-3 w-3" strokeWidth={1.5} />
                        </Button>
                      </div>
                    </div>
                  )}

                  {/* Pipeline Transitions Matrix */}
                  <div className="lg:col-span-7 rounded-[4px] border border-slate-200 dark:border-zinc-800 overflow-hidden">
                    <div className="px-3 py-2 bg-[#F8FAFC] dark:bg-[#18181B] border-b border-slate-200 dark:border-zinc-800 flex items-center justify-between">
                      <span className="text-[10.5px] font-mono font-semibold uppercase tracking-wider text-slate-600 dark:text-zinc-300">
                        Allowed Transitions &amp; Escape Hatches (
                        {activePipeline.transitions.length})
                      </span>
                    </div>
                    <div className="overflow-x-auto max-h-64 overflow-y-auto">
                      <table className="w-full text-left text-xs">
                        <thead className="bg-slate-50/70 dark:bg-zinc-900/50 border-b border-slate-200 dark:border-zinc-800 text-[10.5px] text-slate-500 dark:text-zinc-400">
                          <tr>
                            <th className="px-2.5 py-1.5 font-semibold">Transition</th>
                            <th className="px-2.5 py-1.5 font-semibold">
                              Trigger / Business Action
                            </th>
                            <th className="px-2.5 py-1.5 font-semibold text-right">Path</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 dark:divide-zinc-800/70">
                          {activePipeline.transitions.map((t, i) => {
                            const highlighted =
                              t.from === activeStateCode || t.to === activeStateCode;
                            return (
                              <tr
                                key={`${t.from}-${t.to}-${i}`}
                                onClick={() => setSelectedStateCode(t.to)}
                                className={cn(
                                  "cursor-pointer transition-colors",
                                  highlighted
                                    ? "bg-[#EFF6FF]/70 dark:bg-[#0A4D96]/15"
                                    : "hover:bg-slate-50 dark:hover:bg-zinc-900/40"
                                )}
                              >
                                <td className="px-2.5 py-1.5 font-mono text-[11px] whitespace-nowrap text-slate-800 dark:text-zinc-200">
                                  <span>{getStatusMeta(t.from)?.label ?? t.from}</span>
                                  <span className="mx-1.5 text-slate-400">→</span>
                                  <span className="font-semibold">
                                    {getStatusMeta(t.to)?.label ?? t.to}
                                  </span>
                                </td>
                                <td className="px-2.5 py-1.5 text-[11.5px] text-slate-600 dark:text-zinc-300">
                                  {t.action}
                                </td>
                                <td className="px-2.5 py-1.5 text-right whitespace-nowrap">
                                  <span
                                    className={cn(
                                      "px-1.5 py-0.5 rounded-[3px] text-[10px] font-mono font-semibold uppercase",
                                      t.kind === "happy" &&
                                        "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400",
                                      t.kind === "escape" &&
                                        "bg-sky-500/10 text-[#002B5B] dark:text-[#38BDF8]",
                                      t.kind === "terminal" &&
                                        "bg-rose-500/10 text-rose-700 dark:text-rose-400"
                                    )}
                                  >
                                    {t.kind === "escape"
                                      ? "Recovery"
                                      : t.kind === "happy"
                                        ? "Standard"
                                        : "Exception"}
                                  </span>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              </div>
            </>
          ) : null}
        </TabsContent>

        {/* ============================================================
            TAB 2: COMPLETE SEARCHABLE STATUS DICTIONARY
            ============================================================ */}
        <TabsContent value="dictionary" className="space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div className="relative flex-1 max-w-sm">
              <Search
                className="h-3.5 w-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none"
                strokeWidth={1.5}
              />
              <Input
                value={dictSearch}
                onChange={(e) => setDictSearch(e.target.value)}
                placeholder="Search status, enum code, or workflow rule..."
                className="h-8 pl-8 text-xs bg-white dark:bg-[#111113]"
              />
            </div>
            <div className="flex flex-wrap items-center gap-1">
              {categories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setDictCategory(cat)}
                  className={cn(
                    "px-2 py-1 rounded-[3px] text-[11px] font-medium border transition-colors cursor-pointer",
                    dictCategory === cat
                      ? "bg-[#002B5B] text-white border-[#002B5B]"
                      : "bg-white dark:bg-[#111113] text-slate-600 dark:text-zinc-300 border-slate-200 dark:border-zinc-800 hover:bg-slate-50"
                  )}
                >
                  {cat === "ALL" ? `All (${allUniqueStatuses.length})` : cat}
                </button>
              ))}
            </div>
          </div>

          <div className="rounded-[4px] border border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#111113] overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#F8FAFC] dark:bg-[#18181B] border-b border-slate-200 dark:border-zinc-800 text-[11px] text-slate-500 dark:text-zinc-400">
                  <tr>
                    <th className="px-3 py-2 font-semibold">Status Badge</th>
                    <th className="px-3 py-2 font-semibold">Enum Code</th>
                    <th className="px-3 py-2 font-semibold">Domain</th>
                    <th className="px-3 py-2 font-semibold">Business Definition</th>
                    <th className="px-3 py-2 font-semibold">Next Action / Policy</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-zinc-800/70">
                  {filteredDictionary.map((item) => (
                    <tr
                      key={`${item.category}-${item.code}`}
                      className="hover:bg-slate-50/70 dark:hover:bg-zinc-900/40"
                    >
                      <td className="px-3 py-2 whitespace-nowrap">
                        <StatusBadge status={item.code} />
                      </td>
                      <td className="px-3 py-2 font-mono text-[11px] text-slate-600 dark:text-zinc-400 whitespace-nowrap">
                        {item.code}
                        {item.immutable && (
                          <Lock className="inline h-3 w-3 ml-1.5 opacity-60" strokeWidth={1.75} />
                        )}
                      </td>
                      <td className="px-3 py-2 text-[11px] text-slate-500 dark:text-zinc-400 whitespace-nowrap">
                        {item.category}
                      </td>
                      <td className="px-3 py-2 text-slate-700 dark:text-zinc-300 max-w-md">
                        {item.description}
                      </td>
                      <td className="px-3 py-2 text-slate-600 dark:text-zinc-400 max-w-md">
                        {item.nextAction}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </TabsContent>

        {/* ============================================================
            TAB 3: ENTERPRISE GOVERNANCE RULES + DYNAMIC RBAC MATRIX
            ============================================================ */}
        <TabsContent value="governance" className="space-y-4">
          {/* Governance Rules Grid */}
          <div className="space-y-2">
            <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-zinc-400">
              <Sparkles
                className="h-3.5 w-3.5 text-[#002B5B] dark:text-[#38BDF8]"
                strokeWidth={1.5}
              />
              <span>Enforced ERP Business Rules (From Backend Policy)</span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {governanceRules.map((rule) => (
                <div
                  key={rule.id}
                  className="bg-white dark:bg-[#111113] border border-slate-200 dark:border-zinc-800 rounded-[4px] p-3.5 space-y-1.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] font-mono uppercase tracking-wider text-slate-500 dark:text-zinc-400">
                      {rule.category}
                    </span>
                    <span className="px-2 py-0.5 rounded-[3px] font-mono text-[10.5px] font-semibold bg-[#EFF6FF] dark:bg-[#0A4D96]/25 text-[#002B5B] dark:text-[#38BDF8]">
                      {rule.value}
                    </span>
                  </div>
                  <h3 className="text-xs font-semibold text-slate-900 dark:text-zinc-100">
                    {rule.title}
                  </h3>
                  <p className="text-[11.5px] leading-relaxed text-slate-600 dark:text-zinc-400">
                    {rule.description}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* Dynamic RBAC Matrix from src/lib/rbac.ts */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-zinc-400">
                Role-Based Access Control Matrix (Auto-derived from rbac.ts)
              </span>
              <span className="text-[11px] font-mono text-[#002B5B] dark:text-[#38BDF8]">
                Active Role: {currentRole}
              </span>
            </div>
            <div className="rounded-[4px] border border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#111113] overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#F8FAFC] dark:bg-[#18181B] border-b border-slate-200 dark:border-zinc-800 text-[11px] text-slate-500 dark:text-zinc-400">
                    <tr>
                      <th className="px-3 py-2 font-semibold">ERP Module</th>
                      {ROLE_OPTIONS.map((r) => (
                        <th
                          key={r.role}
                          className={cn(
                            "px-3 py-2 font-mono font-semibold text-center",
                            r.role === currentRole &&
                              "text-[#002B5B] dark:text-[#38BDF8] bg-[#EFF6FF]/60 dark:bg-[#0A4D96]/15"
                          )}
                        >
                          {r.code}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-zinc-800/70">
                    {moduleEntries.map(([mod, allowed]) => (
                      <tr key={mod} className="hover:bg-slate-50/70 dark:hover:bg-zinc-900/40">
                        <td className="px-3 py-1.5 font-mono text-[11.5px] font-medium text-slate-800 dark:text-zinc-200">
                          {mod.replace(/_/g, " / ")}
                        </td>
                        {ROLE_OPTIONS.map((r) => {
                          const hasAccess = allowed.includes(r.role);
                          return (
                            <td
                              key={r.role}
                              className={cn(
                                "px-3 py-1.5 text-center",
                                r.role === currentRole && "bg-[#EFF6FF]/40 dark:bg-[#0A4D96]/10"
                              )}
                            >
                              {hasAccess ? (
                                <Check
                                  className="h-3.5 w-3.5 mx-auto text-emerald-600 dark:text-emerald-400"
                                  strokeWidth={2.25}
                                />
                              ) : (
                                <span className="text-slate-300 dark:text-zinc-700">—</span>
                              )}
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
