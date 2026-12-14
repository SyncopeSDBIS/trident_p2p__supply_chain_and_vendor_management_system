import React, { useCallback, useEffect, useMemo, useState } from "react";
import axios, { AxiosError, AxiosResponse } from "axios";
import { apiClient } from "@/services/apiClient";
import { useUiStore } from "@/store/useUiStore";
import { useTabManager } from "@/hooks/useTabManager";
import { useSetBreadcrumbMeta } from "@/context/BreadcrumbContext";
import { useMetadataDictionary } from "@/hooks/useMetadataDictionary";
import { StatusBadge } from "@/components/domain/StatusBadge";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Alert } from "@/components/ui/alert";
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  Code2,
  Compass,
  Copy,
  Download,
  ExternalLink,
  FileCode2,
  Filter,
  GitCompare,
  History,
  Link as LinkIcon,
  Pencil,
  Play,
  RefreshCw,
  Search,
  Send,
  Table as TableIcon,
  Terminal,
  X,
} from "lucide-react";
import { cn, formatDisplayId } from "@/lib/utils";

const DEFAULT_ROOT = "/api/data-rest";
const DISCOVERY_CANDIDATES = ["/api/data-rest", "/api", "/"];

type HttpMethod = "GET" | "OPTIONS" | "POST" | "PATCH" | "DELETE";
type ViewMode = "structured" | "raw";

interface HalLink {
  href: string;
  templated?: boolean;
  title?: string;
}

interface HalPage {
  size: number;
  totalElements: number;
  totalPages: number;
  number: number;
}

interface AlpsDescriptor {
  id?: string;
  name?: string;
  type?: string;
  rt?: string;
  href?: string;
  doc?: { value?: string; format?: string } | string;
  descriptor?: AlpsDescriptor[];
}

interface HalPayload {
  _embedded?: Record<string, Array<Record<string, unknown>>>;
  _links?: Record<string, HalLink | HalLink[]>;
  page?: HalPage;
  alps?: {
    version?: string;
    descriptor?: AlpsDescriptor[];
  };
  [key: string]: unknown;
}

interface InspectionResult {
  method: HttpMethod;
  endpoint: string;
  status: number;
  statusText: string;
  durationMs: number;
  headers: Record<string, string>;
  data: HalPayload | null;
}

interface DiagnosticError {
  status?: number;
  code: string;
  title: string;
  detail: string;
  durationMs: number;
}

function normalizeHalHref(rawHref: string): string {
  const cleaned = rawHref.replace(/\{[^}]+\}/g, "").trim();
  if (!cleaned) return DEFAULT_ROOT;
  try {
    const parsed = new URL(cleaned);
    return parsed.pathname + parsed.search;
  } catch {
    return cleaned.startsWith("/") ? cleaned : `/${cleaned}`;
  }
}

function normalizeLinks(
  links?: Record<string, HalLink | HalLink[]>
): Array<{ rel: string; href: string; templated?: boolean }> {
  if (!links) return [];
  const list: Array<{ rel: string; href: string; templated?: boolean }> = [];
  for (const [rel, value] of Object.entries(links)) {
    if (Array.isArray(value)) {
      value.forEach((item, idx) => {
        if (item?.href) {
          list.push({
            rel: `${rel}[${idx}]`,
            href: item.href,
            templated: item.templated,
          });
        }
      });
    } else if (value?.href) {
      list.push({ rel, href: value.href, templated: value.templated });
    }
  }
  return list;
}

function formatCellValue(value: unknown): string {
  if (value === null || value === undefined) return "—";
  if (typeof value === "boolean") return value ? "true" : "false";
  if (typeof value === "string") {
    if (/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value.trim())) {
      return formatDisplayId(value);
    }
    return value;
  }
  if (typeof value === "number") return String(value);
  if (Array.isArray(value)) return `[${value.length} items]`;
  if (typeof value === "object") {
    const obj = value as Record<string, unknown>;
    if ("value" in obj && (typeof obj.value === "string" || typeof obj.value === "number")) {
      return String(obj.value);
    }
    if ("valoare" in obj && "moneda" in obj) {
      return `${obj.valoare} ${obj.moneda}`;
    }
    const keys = Object.keys(obj);
    return keys.length === 0
      ? "{}"
      : `{${keys.slice(0, 3).join(", ")}${keys.length > 3 ? "…" : ""}}`;
  }
  return String(value);
}

function buildDiagnosticError(err: unknown, endpoint: string, durationMs: number): DiagnosticError {
  if (axios.isAxiosError(err)) {
    const axErr = err as AxiosError<Record<string, unknown>>;
    const status = axErr.response?.status;
    const serverMsg =
      (axErr.response?.data?.detail as string) ||
      (axErr.response?.data?.message as string) ||
      (axErr.response?.data?.error as string) ||
      axErr.message;

    if (!axErr.response) {
      return {
        code: "NETWORK_ERROR",
        title: "Network Error / Backend Offline or CORS Blocked",
        detail: `Unable to reach ${endpoint}. Verify Spring Boot is running on port 8080 and Vite proxy / CORS allows this origin.`,
        durationMs,
      };
    }
    if (status === 401) {
      return {
        status,
        code: "HTTP_401",
        title: "401 Unauthorized — Authentication Required",
        detail:
          serverMsg ||
          "JWT session is missing or expired. Sign in again with an administrator account.",
        durationMs,
      };
    }
    if (status === 403) {
      return {
        status,
        code: "HTTP_403",
        title: "403 Forbidden — ROLE_ADMIN Required",
        detail: serverMsg || "Spring Data REST endpoints require ROLE_ADMIN privileges.",
        durationMs,
      };
    }
    if (status === 404) {
      return {
        status,
        code: "HTTP_404",
        title: `404 Not Found — Resource Does Not Exist`,
        detail: `Endpoint "${endpoint}" was not found. Use Auto-Discover Root to inspect available Spring Data REST collections.`,
        durationMs,
      };
    }
    return {
      status,
      code: `HTTP_${status}`,
      title: `HTTP ${status} ${axErr.response.statusText || "Request Error"}`,
      detail: serverMsg || "The server rejected the HATEOAS request.",
      durationMs,
    };
  }

  const generic = err as { status?: number; title?: string; detail?: string; message?: string };
  if (generic?.status) {
    return {
      status: generic.status,
      code: `HTTP_${generic.status}`,
      title: generic.title || `HTTP ${generic.status}`,
      detail: generic.detail || generic.message || "Request failed.",
      durationMs,
    };
  }

  return {
    code: "UNKNOWN_ERROR",
    title: "Unexpected Request Failure",
    detail: generic?.detail || generic?.message || "Failed to execute HATEOAS request.",
    durationMs,
  };
}

function JsonHighlighter({ data }: { data: unknown }) {
  const json = useMemo(() => JSON.stringify(data, null, 2) ?? "", [data]);

  const highlighted = useMemo(() => {
    const tokens = json.split(
      /("(?:\\u[a-zA-Z0-9]{4}|\\[^u]|[^\\"])*"(?:\s*:)?|\b(?:true|false|null)\b|-?\d+(?:\.\d*)?(?:[eE][+-]?\d+)?)/g
    );
    return tokens.map((token, idx) => {
      if (!token) return null;
      if (/^"/.test(token)) {
        if (/:$/.test(token)) {
          return (
            <span key={idx} className="text-[#0A4D96] dark:text-[#38BDF8] font-medium">
              {token}
            </span>
          );
        }
        return (
          <span key={idx} className="text-emerald-700 dark:text-emerald-400">
            {token}
          </span>
        );
      }
      if (/^(true|false)$/.test(token)) {
        return (
          <span key={idx} className="text-amber-700 dark:text-amber-400">
            {token}
          </span>
        );
      }
      if (token === "null") {
        return (
          <span key={idx} className="text-slate-400 dark:text-zinc-500 italic">
            {token}
          </span>
        );
      }
      if (/^-?\d/.test(token)) {
        return (
          <span key={idx} className="text-violet-700 dark:text-violet-400">
            {token}
          </span>
        );
      }
      return <React.Fragment key={idx}>{token}</React.Fragment>;
    });
  }, [json]);

  return (
    <pre className="p-3 bg-[#F8FAFC] dark:bg-[#060E1F] border border-slate-200 dark:border-zinc-800 rounded-[4px] font-mono text-[11.5px] leading-relaxed overflow-x-auto max-h-[420px] text-slate-800 dark:text-zinc-200">
      {highlighted}
    </pre>
  );
}

interface AuditProbeEntry {
  id: number;
  method: HttpMethod;
  endpoint: string;
  status: number;
  durationMs: number;
}

function extractTemplateParams(href: string): string[] {
  const match = href.match(/\{\?([^}]+)\}/);
  if (!match) return [];
  return match[1]
    .split(",")
    .map((p) => p.replace(/\*$/, "").trim())
    .filter(Boolean);
}

function downloadBlob(filename: string, content: string, mime: string) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

function exportEmbeddedToCsv(collectionName: string, items: Array<Record<string, unknown>>) {
  if (items.length === 0) return;
  const cols = Array.from(
    new Set(
      items.flatMap((row) => Object.keys(row).filter((k) => k !== "_links" && k !== "_embedded"))
    )
  );
  const escape = (val: unknown) => {
    const str =
      val === null || val === undefined
        ? ""
        : typeof val === "object"
          ? JSON.stringify(val)
          : String(val);
    return `"${str.replace(/"/g, '""')}"`;
  };
  const header = cols.map(escape).join(",");
  const rows = items.map((row) => cols.map((c) => escape(row[c])).join(","));
  downloadBlob(
    `${collectionName}-export.csv`,
    [header, ...rows].join("\n"),
    "text/csv;charset=utf-8"
  );
}

export function DataRestExplorerView() {
  const pushToast = useUiStore((s) => s.pushToast);
  const { setHasUnsavedChanges } = useTabManager();

  const [history, setHistory] = useState<string[]>([DEFAULT_ROOT]);
  const [historyIndex, setHistoryIndex] = useState(0);
  const endpoint = history[historyIndex];

  const [urlInput, setUrlInput] = useState(DEFAULT_ROOT);
  const [rootLinks, setRootLinks] = useState<Array<{ rel: string; href: string }>>([]);
  const [viewMode, setViewMode] = useState<ViewMode>("structured");

  const [method, setMethod] = useState<HttpMethod>("GET");
  const [requestBody, setRequestBody] = useState("{\n  \n}");
  const [showHeaders, setShowHeaders] = useState(false);

  useEffect(() => {
    const isEditingBody =
      (method === "POST" || method === "PATCH") &&
      requestBody.trim() !== "" &&
      requestBody.trim() !== "{\n  \n}" &&
      requestBody.trim() !== "{}";
    setHasUnsavedChanges(isEditingBody);
    return () => setHasUnsavedChanges(false);
  }, [method, requestBody, setHasUnsavedChanges]);

  const [loading, setLoading] = useState(false);
  const [discovering, setDiscovering] = useState(false);
  const [result, setResult] = useState<InspectionResult | null>(null);
  const [error, setError] = useState<DiagnosticError | null>(null);

  const [activeTemplate, setActiveTemplate] = useState<{
    rel: string;
    baseHref: string;
    params: string[];
  } | null>(null);
  const [templateValues, setTemplateValues] = useState<Record<string, string>>({});
  const [sortField, setSortField] = useState<string>("");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("desc");
  const [projection, setProjection] = useState<"" | "summary">("");
  const [probeLog, setProbeLog] = useState<AuditProbeEntry[]>([]);
  const [embeddedFilter, setEmbeddedFilter] = useState("");
  const [previousSnapshots, setPreviousSnapshots] = useState<Record<string, HalPayload>>({});
  const [showDiff, setShowDiff] = useState(false);
  const { getStatusMeta } = useMetadataDictionary();

  const executeRequest = useCallback(
    async (targetEndpoint: string, reqMethod: HttpMethod = "GET", bodyStr?: string) => {
      setLoading(true);
      setError(null);
      const started = performance.now();

      try {
        let parsedBody: unknown = undefined;
        if ((reqMethod === "POST" || reqMethod === "PATCH") && bodyStr && bodyStr.trim()) {
          parsedBody = JSON.parse(bodyStr);
        }

        const response: AxiosResponse<HalPayload> = await apiClient.request<HalPayload>({
          url: targetEndpoint,
          baseURL: "",
          method: reqMethod,
          data: parsedBody,
          headers: {
            Accept: "application/hal+json, application/alps+json, application/json",
            ...(parsedBody !== undefined ? { "Content-Type": "application/json" } : {}),
          },
        });

        const durationMs = Math.round(performance.now() - started);
        const flatHeaders: Record<string, string> = {};
        Object.entries(response.headers || {}).forEach(([k, v]) => {
          if (v !== undefined && v !== null) {
            flatHeaders[k.toLowerCase()] = Array.isArray(v) ? v.join(", ") : String(v);
          }
        });

        const payload = response.data && typeof response.data === "object" ? response.data : null;

        setResult((prevResult) => {
          if (prevResult?.endpoint === targetEndpoint && prevResult.data) {
            setPreviousSnapshots((snaps) => ({
              ...snaps,
              [targetEndpoint]: prevResult.data as HalPayload,
            }));
          }
          return {
            method: reqMethod,
            endpoint: targetEndpoint,
            status: response.status,
            statusText: response.statusText || "OK",
            durationMs,
            headers: flatHeaders,
            data: payload,
          };
        });
        setProbeLog((prev) => [
          {
            id: Date.now(),
            method: reqMethod,
            endpoint: targetEndpoint,
            status: response.status,
            durationMs,
          },
          ...prev
            .filter((p) => !(p.endpoint === targetEndpoint && p.method === reqMethod))
            .slice(0, 7),
        ]);

        if (
          reqMethod === "GET" &&
          payload?._links &&
          !payload._embedded &&
          !payload.alps &&
          (targetEndpoint === DEFAULT_ROOT || targetEndpoint === "/api" || targetEndpoint === "/")
        ) {
          const discovered = normalizeLinks(payload._links).filter((l) => l.rel !== "self");
          if (discovered.length > 0) {
            setRootLinks(discovered.map((d) => ({ rel: d.rel, href: normalizeHalHref(d.href) })));
          }
        }

        if (reqMethod === "OPTIONS") {
          setShowHeaders(true);
          pushToast({
            variant: "info",
            title: `OPTIONS ${response.status}`,
            description: flatHeaders["allow"]
              ? `Allow: ${flatHeaders["allow"]}`
              : `Completed in ${durationMs} ms`,
          });
        } else if (reqMethod !== "GET") {
          pushToast({
            variant: "success",
            title: `${reqMethod} ${response.status}`,
            description: `${targetEndpoint} (${durationMs} ms)`,
          });
        }
      } catch (err) {
        const durationMs = Math.round(performance.now() - started);
        if (err instanceof SyntaxError) {
          setError({
            code: "INVALID_JSON",
            title: "Invalid JSON Request Body",
            detail: err.message,
            durationMs,
          });
        } else {
          setError(buildDiagnosticError(err, targetEndpoint, durationMs));
        }
      } finally {
        setLoading(false);
      }
    },
    [pushToast]
  );

  const navigateTo = useCallback(
    (rawHref: string) => {
      const normalized = normalizeHalHref(rawHref);
      setHistory((prev) => {
        const sliced = prev.slice(0, historyIndex + 1);
        if (sliced[sliced.length - 1] === normalized) return sliced;
        return [...sliced, normalized];
      });
      setHistoryIndex((prev) => {
        const current = history[prev];
        return current === normalized ? prev : prev + 1;
      });
      setUrlInput(normalized);
      setMethod("GET");
    },
    [history, historyIndex]
  );

  const handleAutoDiscover = useCallback(async () => {
    setDiscovering(true);
    for (const candidate of DISCOVERY_CANDIDATES) {
      try {
        const res = await apiClient.get<HalPayload>(candidate, {
          baseURL: "",
          headers: { Accept: "application/hal+json, application/json" },
        });
        if (res.data && typeof res.data === "object" && res.data._links) {
          const discovered = normalizeLinks(res.data._links)
            .filter((l) => l.rel !== "self")
            .map((l) => ({ rel: l.rel, href: normalizeHalHref(l.href) }));
          setRootLinks(discovered);
          navigateTo(candidate);
          pushToast({
            variant: "success",
            title: "HATEOAS Root Discovered",
            description: `${candidate} · ${discovered.length} link(s) found`,
          });
          setDiscovering(false);
          return;
        }
      } catch {
        // try next candidate
      }
    }
    setDiscovering(false);
    pushToast({
      variant: "error",
      title: "Root Discovery Failed",
      description: `No HAL _links root responded at ${DISCOVERY_CANDIDATES.join(", ")}.`,
    });
  }, [navigateTo, pushToast]);

  useEffect(() => {
    setUrlInput(endpoint);
    void executeRequest(endpoint, "GET");
  }, [endpoint, executeRequest]);

  // Push compact live HATEOAS trail (skip redundant root /api/data-rest step)
  const hateoasTrail = useMemo(() => {
    return history
      .slice(0, historyIndex + 1)
      .map((stepPath, idx) => ({ stepPath, idx }))
      .filter(
        ({ stepPath }) => stepPath !== DEFAULT_ROOT && stepPath !== "/" && stepPath !== "/api"
      )
      .map(({ stepPath, idx }) => {
        const compactLabel = stepPath.replace(/^\/api\/data-rest/, "") || "/";
        return {
          id: `${stepPath}-${idx}`,
          label: compactLabel,
          onClick: idx < historyIndex ? () => setHistoryIndex(idx) : undefined,
        };
      });
  }, [history, historyIndex]);

  useSetBreadcrumbMeta(
    {
      statusBadge: result
        ? {
            label: `${result.status} ${result.statusText} • ${result.durationMs}ms`,
            variant:
              result.status >= 200 && result.status < 300
                ? "success"
                : result.status >= 400
                  ? "danger"
                  : "info",
            title: `HTTP ${result.status} ${result.statusText}`,
            category: "Spring Data REST Probe",
            description: `Live HAL/JSON response from ${endpoint} completed in ${result.durationMs}ms.`,
            actionHint:
              result.status >= 200 && result.status < 300
                ? "Follow _links hypermedia relations, apply /search query filters, or export the dataset."
                : "Inspect response headers and payload below or use Auto-Discover Root to locate active collections.",
          }
        : error
          ? {
              label: `${error.code} • ${error.durationMs}ms`,
              variant: "danger",
              title: `Probe Failed (${error.code})`,
              category: "Spring Data REST Probe",
              description: `Request to ${endpoint} failed after ${error.durationMs}ms (${error.detail || error.title}).`,
              actionHint:
                "Verify backend availability, authentication scope (ADMIN/AUDIT), or click Auto-Discover Root.",
            }
          : undefined,
      dynamicTrail: hateoasTrail,
      copyValue: endpoint,
    },
    [result, error, hateoasTrail, endpoint]
  );

  const handleBack = () => {
    if (historyIndex > 0) setHistoryIndex(historyIndex - 1);
  };

  const handleForward = () => {
    if (historyIndex < history.length - 1) setHistoryIndex(historyIndex + 1);
  };

  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const target = normalizeHalHref(urlInput);
    if (method !== "GET") {
      if (
        (method === "DELETE" || method === "POST" || method === "PATCH") &&
        !window.confirm(`Send ${method} request to ${target}?`)
      ) {
        return;
      }
      void executeRequest(target, method, requestBody);
      return;
    }
    if (target === endpoint) {
      void executeRequest(target, "GET");
    } else {
      navigateTo(target);
    }
  };

  const handleCopyJson = async () => {
    if (!result?.data) return;
    try {
      await navigator.clipboard.writeText(JSON.stringify(result.data, null, 2));
      pushToast({
        variant: "success",
        title: "Copied HAL/JSON",
        description: `Payload from ${result.endpoint} copied to clipboard.`,
      });
    } catch {
      pushToast({
        variant: "error",
        title: "Clipboard Unavailable",
        description: "Browser blocked clipboard access.",
      });
    }
  };

  const payload = result?.data ?? null;
  const links = useMemo(() => normalizeLinks(payload?._links), [payload]);
  const embeddedEntries = useMemo(
    () => (payload?._embedded ? Object.entries(payload._embedded) : []),
    [payload]
  );
  const alpsDescriptors = payload?.alps?.descriptor ?? null;

  const singleResourceFields = useMemo(() => {
    if (!payload || payload._embedded || payload.alps) return [];
    return Object.entries(payload).filter(([key]) => key !== "_links" && key !== "page");
  }, [payload]);

  const pageLinks = useMemo(() => {
    const map: Record<string, string> = {};
    links.forEach((l) => {
      if (["first", "prev", "next", "last"].includes(l.rel)) {
        map[l.rel] = l.href;
      }
    });
    return map;
  }, [links]);

  const statusTone = !result
    ? "bg-slate-100 text-slate-700"
    : result.status >= 200 && result.status < 300
      ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/20"
      : result.status >= 400
        ? "bg-rose-500/10 text-rose-700 dark:text-rose-400 border-rose-500/20"
        : "bg-sky-500/10 text-sky-700 dark:text-sky-400 border-sky-500/20";

  const applyCollectionQuery = (overrides: {
    size?: number;
    sort?: string;
    dir?: "asc" | "desc";
    proj?: "" | "summary";
  }) => {
    const basePath = endpoint.split("?")[0];
    const currentParams = new URLSearchParams(endpoint.includes("?") ? endpoint.split("?")[1] : "");
    const nextSize =
      overrides.size ?? (Number(currentParams.get("size")) || payload?.page?.size || 20);
    const nextSort = overrides.sort !== undefined ? overrides.sort : sortField;
    const nextDir = overrides.dir !== undefined ? overrides.dir : sortDir;
    const nextProj = overrides.proj !== undefined ? overrides.proj : projection;

    currentParams.set("page", "0");
    currentParams.set("size", String(nextSize));
    if (nextSort) {
      currentParams.set("sort", `${nextSort},${nextDir}`);
    } else {
      currentParams.delete("sort");
    }
    if (nextProj) {
      currentParams.set("projection", nextProj);
    } else {
      currentParams.delete("projection");
    }

    setSortField(nextSort);
    setSortDir(nextDir);
    setProjection(nextProj);
    navigateTo(`${basePath}?${currentParams.toString()}`);
  };

  const handleTemplateLinkClick = (link: { rel: string; href: string; templated?: boolean }) => {
    const allParams = extractTemplateParams(link.href);
    const filterParams = allParams.filter(
      (p) => !["page", "size", "sort", "projection"].includes(p)
    );
    if (link.templated && filterParams.length > 0) {
      setActiveTemplate({
        rel: link.rel,
        baseHref: normalizeHalHref(link.href),
        params: filterParams,
      });
      setTemplateValues({});
      return;
    }
    setActiveTemplate(null);
    navigateTo(link.href);
  };

  const executeTemplateQuery = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeTemplate) return;
    const qs = new URLSearchParams();
    for (const key of activeTemplate.params) {
      const val = (templateValues[key] || "").trim();
      if (val) qs.set(key, val);
    }
    const target = qs.toString()
      ? `${activeTemplate.baseHref}?${qs.toString()}`
      : activeTemplate.baseHref;
    setActiveTemplate(null);
    navigateTo(target);
  };

  const supportsSummaryProjection =
    endpoint.includes("comenzi-data") || endpoint.includes("ordine-plata-data");

  const handleCopyCurl = async () => {
    const fullUrl =
      typeof window !== "undefined" ? `${window.location.origin}${endpoint}` : endpoint;
    const lines = [
      `curl -X ${method} "${fullUrl}" \\`,
      `  -H "Accept: application/hal+json" \\`,
      `  -H "Authorization: Bearer <YOUR_JWT_TOKEN>"`,
    ];
    if ((method === "POST" || method === "PATCH") && requestBody.trim()) {
      lines[lines.length - 1] += " \\";
      lines.push(`  -H "Content-Type: application/json" \\`);
      lines.push(`  -d '${requestBody.trim().replace(/'/g, "'\\''")}'`);
    }
    try {
      await navigator.clipboard.writeText(lines.join("\n"));
      pushToast({
        variant: "success",
        title: "cURL Command Copied",
        description: `${method} ${endpoint} (JWT placeholder redacted)`,
      });
    } catch {
      // clipboard blocked
    }
  };

  const handlePreparePatch = () => {
    if (!payload) return;
    const editable: Record<string, unknown> = {};
    Object.entries(payload).forEach(([k, v]) => {
      if (k !== "_links" && k !== "_embedded" && k !== "page" && k !== "alps") {
        editable[k] = v;
      }
    });
    setMethod("PATCH");
    setRequestBody(JSON.stringify(editable, null, 2));
    pushToast({
      variant: "info",
      title: "PATCH Editor Ready",
      description: "Edit desired fields in the JSON payload above and click Send PATCH.",
    });
  };

  const diffEntries = useMemo(() => {
    const prev = previousSnapshots[endpoint];
    if (!prev || !payload) return [];
    const keys = Array.from(new Set([...Object.keys(prev), ...Object.keys(payload)])).filter(
      (k) => k !== "_links" && k !== "alps"
    );
    const diffs: Array<{ key: string; before: string; after: string }> = [];
    for (const key of keys) {
      const b = JSON.stringify(prev[key]);
      const a = JSON.stringify(payload[key]);
      if (b !== a) {
        diffs.push({
          key,
          before: b ?? "undefined",
          after: a ?? "undefined",
        });
      }
    }
    return diffs;
  }, [previousSnapshots, endpoint, payload]);

  const hasPreviousSnapshot = Boolean(previousSnapshots[endpoint]);

  return (
    <div className="space-y-3">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <h1 className="text-base font-semibold tracking-tight text-slate-900 dark:text-zinc-100">
            Spring Data REST HATEOAS Explorer
          </h1>
          <p className="text-xs text-slate-500 dark:text-zinc-400">
            Richardson Level 3 HAL/JSON hypermedia navigator for audit and resource inspection
          </p>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          <Button
            variant="outline"
            size="sm"
            onClick={() => void handleAutoDiscover()}
            disabled={discovering}
            className="gap-1.5"
          >
            <Compass className="h-3.5 w-3.5" strokeWidth={1.5} />
            <span>{discovering ? "Discovering..." : "Discover Root"}</span>
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => void executeRequest(endpoint, "GET")}
            disabled={loading}
            className="gap-1.5"
          >
            <RefreshCw className={cn("h-3.5 w-3.5", loading && "animate-spin")} strokeWidth={1.5} />
            <span>Refresh</span>
          </Button>
        </div>
      </div>

      {/* Discovered Root Resource Pills */}
      {rootLinks.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5 bg-white dark:bg-[#111113] border border-slate-200 dark:border-zinc-800 rounded-[4px] px-3 py-2">
          <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 dark:text-zinc-500 mr-1">
            Resources:
          </span>
          <button
            type="button"
            onClick={() => navigateTo(DEFAULT_ROOT)}
            className={cn(
              "px-2 py-0.5 text-[11px] font-mono rounded-[3px] border transition-colors cursor-pointer",
              endpoint === DEFAULT_ROOT
                ? "bg-[#002B5B] text-white border-[#002B5B]"
                : "bg-[#F8FAFC] dark:bg-[#18181B] text-slate-700 dark:text-zinc-300 border-slate-200 dark:border-zinc-700 hover:bg-[#F1F5F9]"
            )}
          >
            root
          </button>
          {rootLinks.map((item) => {
            const active = endpoint === item.href || endpoint.startsWith(`${item.href}?`);
            return (
              <button
                key={item.rel}
                type="button"
                onClick={() => navigateTo(item.href)}
                className={cn(
                  "px-2 py-0.5 text-[11px] font-mono rounded-[3px] border transition-colors cursor-pointer",
                  active
                    ? "bg-[#002B5B] text-white border-[#002B5B]"
                    : "bg-[#F8FAFC] dark:bg-[#18181B] text-slate-700 dark:text-zinc-300 border-slate-200 dark:border-zinc-700 hover:bg-[#F1F5F9]"
                )}
              >
                {item.rel}
              </button>
            );
          })}
        </div>
      )}

      {/* Main Inspector Container */}
      <div className="bg-white dark:bg-[#111113] border border-slate-200 dark:border-zinc-800 rounded-[4px] p-3 space-y-3">
        {/* Request Bar: History + Method + Endpoint Input + Execute */}
        <form
          onSubmit={handleManualSubmit}
          className="flex flex-wrap items-center gap-2 border-b border-slate-200 dark:border-zinc-800 pb-2.5"
        >
          <div className="inline-flex items-center gap-1">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleBack}
              disabled={historyIndex === 0}
              aria-label="Navigate back"
              className="h-8 w-8 p-0"
            >
              <ArrowLeft className="h-3.5 w-3.5" strokeWidth={1.5} />
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleForward}
              disabled={historyIndex >= history.length - 1}
              aria-label="Navigate forward"
              className="h-8 w-8 p-0"
            >
              <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.5} />
            </Button>
          </div>

          <select
            aria-label="HTTP Method"
            value={method}
            onChange={(e) => setMethod(e.target.value as HttpMethod)}
            className="h-8 px-2 text-xs font-mono font-semibold rounded-[4px] border border-slate-200 dark:border-zinc-700 bg-[#F8FAFC] dark:bg-[#18181B] text-slate-900 dark:text-zinc-100"
          >
            <option value="GET">GET</option>
            <option value="OPTIONS">OPTIONS</option>
            <option value="POST">POST</option>
            <option value="PATCH">PATCH</option>
            <option value="DELETE">DELETE</option>
          </select>

          <div className="flex-1 min-w-[220px]">
            <Input
              value={urlInput}
              onChange={(e) => setUrlInput(e.target.value)}
              placeholder="/api/data-rest/comenzi-data"
              className="h-8 font-mono text-xs"
              aria-label="HATEOAS Endpoint URL"
            />
          </div>

          <Button type="submit" size="sm" disabled={loading} className="h-8 gap-1.5">
            {method === "GET" ? (
              <Play className="h-3 w-3" strokeWidth={1.5} />
            ) : (
              <Send className="h-3 w-3" strokeWidth={1.5} />
            )}
            <span>{method === "GET" ? "Fetch" : `Send ${method}`}</span>
          </Button>
        </form>

        {/* Optional JSON Body for POST / PATCH */}
        {(method === "POST" || method === "PATCH") && (
          <div className="space-y-1">
            <label
              htmlFor="hal-request-body"
              className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-zinc-400"
            >
              JSON Request Payload ({method})
            </label>
            <textarea
              id="hal-request-body"
              value={requestBody}
              onChange={(e) => setRequestBody(e.target.value)}
              rows={4}
              className="w-full p-2 font-mono text-xs rounded-[4px] border border-slate-200 dark:border-zinc-800 bg-[#F8FAFC] dark:bg-[#09090B] text-slate-900 dark:text-zinc-100 focus:outline-none focus:ring-1 focus:ring-[#002B5B]"
            />
          </div>
        )}

        {/* Navigation History Trail */}
        {history.length > 1 && (
          <div className="flex items-center gap-1 overflow-x-auto text-[11px] text-slate-500 dark:text-zinc-400 pb-1">
            <span className="text-[10px] uppercase tracking-wider font-semibold shrink-0 mr-1">
              Trail:
            </span>
            {history
              .slice(Math.max(0, historyIndex - 4), historyIndex + 1)
              .map((step, idx, arr) => {
                const targetIdx = Math.max(0, historyIndex - 4) + idx;
                const isCurrent = targetIdx === historyIndex;
                return (
                  <React.Fragment key={`${step}-${targetIdx}`}>
                    <button
                      type="button"
                      onClick={() => setHistoryIndex(targetIdx)}
                      className={cn(
                        "font-mono px-1.5 py-0.5 rounded-[2px] shrink-0 cursor-pointer",
                        isCurrent
                          ? "bg-[#002B5B]/10 text-[#002B5B] dark:bg-[#0A4D96]/30 dark:text-[#38BDF8] font-semibold"
                          : "hover:text-slate-900 dark:hover:text-zinc-100"
                      )}
                    >
                      {step}
                    </button>
                    {idx < arr.length - 1 && <span className="opacity-40">/</span>}
                  </React.Fragment>
                );
              })}
          </div>
        )}

        {/* Audit Telemetry Strip: Status, Duration, Allow, Headers Toggle, View Mode */}
        {result && (
          <div className="flex flex-wrap items-center justify-between gap-2 bg-[#F8FAFC] dark:bg-[#09090B] border border-slate-200 dark:border-zinc-800 rounded-[4px] px-2.5 py-1.5 text-xs">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={cn(
                  "font-mono font-semibold text-[11px] px-2 py-0.5 rounded-[3px] border",
                  statusTone
                )}
              >
                {result.method} {result.status} {result.statusText}
              </span>
              <span className="font-mono text-[11px] text-slate-500 dark:text-zinc-400 tabular-nums">
                {result.durationMs} ms
              </span>
              {result.headers["allow"] && (
                <span className="font-mono text-[11px] text-[#002B5B] dark:text-[#38BDF8]">
                  Allow: {result.headers["allow"]}
                </span>
              )}
              <button
                type="button"
                onClick={() => setShowHeaders((v) => !v)}
                className="text-[11px] font-medium text-slate-600 dark:text-zinc-300 underline underline-offset-2 hover:text-slate-900 dark:hover:text-white cursor-pointer"
              >
                {showHeaders ? "Hide Headers" : `Headers (${Object.keys(result.headers).length})`}
              </button>
            </div>

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setViewMode("structured")}
                className={cn(
                  "inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium rounded-[3px] border cursor-pointer",
                  viewMode === "structured"
                    ? "bg-[#002B5B] text-white border-[#002B5B]"
                    : "bg-white dark:bg-[#111113] text-slate-600 dark:text-zinc-300 border-slate-200 dark:border-zinc-700"
                )}
              >
                <TableIcon className="h-3 w-3" strokeWidth={1.5} />
                <span>Structured</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode("raw")}
                className={cn(
                  "inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium rounded-[3px] border cursor-pointer",
                  viewMode === "raw"
                    ? "bg-[#002B5B] text-white border-[#002B5B]"
                    : "bg-white dark:bg-[#111113] text-slate-600 dark:text-zinc-300 border-slate-200 dark:border-zinc-700"
                )}
              >
                <Code2 className="h-3 w-3" strokeWidth={1.5} />
                <span>Raw HAL/JSON</span>
              </button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => void handleCopyCurl()}
                className="h-6 px-2 text-[11px] gap-1"
                title="Copy reproducible cURL command with Accept: application/hal+json"
              >
                <Terminal className="h-3 w-3" strokeWidth={1.5} />
                <span>cURL</span>
              </Button>
              {hasPreviousSnapshot && (
                <Button
                  type="button"
                  variant={showDiff ? "default" : "outline"}
                  size="sm"
                  onClick={() => setShowDiff((v) => !v)}
                  className="h-6 px-2 text-[11px] gap-1"
                  title="Compare current response against previous snapshot for this endpoint"
                >
                  <GitCompare className="h-3 w-3" strokeWidth={1.5} />
                  <span>Diff ({diffEntries.length})</span>
                </Button>
              )}
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => void handleCopyJson()}
                disabled={!payload}
                className="h-6 px-2 text-[11px] gap-1"
              >
                <Copy className="h-3 w-3" strokeWidth={1.5} />
                <span>Copy</span>
              </Button>
            </div>
          </div>
        )}

        {/* Collapsible Response Headers Audit Table */}
        {showHeaders && result && (
          <div className="border border-slate-200 dark:border-zinc-800 rounded-[4px] overflow-hidden">
            <table className="w-full text-left text-[11.5px] font-mono">
              <thead className="bg-[#F8FAFC] dark:bg-[#18181B] border-b border-slate-200 dark:border-zinc-800 text-slate-500 dark:text-zinc-400">
                <tr>
                  <th className="px-2.5 py-1.5 font-semibold w-48">Response Header</th>
                  <th className="px-2.5 py-1.5 font-semibold">Value</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-zinc-800/70">
                {Object.entries(result.headers).map(([k, v]) => (
                  <tr key={k}>
                    <td className="px-2.5 py-1 text-[#002B5B] dark:text-[#38BDF8] font-medium">
                      {k}
                    </td>
                    <td className="px-2.5 py-1 text-slate-700 dark:text-zinc-300 break-all">{v}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Collapsible Live Audit Diff Table */}
        {showDiff && hasPreviousSnapshot && (
          <div className="border border-amber-500/30 dark:border-amber-500/25 rounded-[4px] overflow-hidden bg-amber-50/30 dark:bg-amber-500/[0.04]">
            <div className="flex items-center justify-between px-2.5 py-1.5 bg-amber-50/80 dark:bg-amber-500/10 border-b border-amber-500/20 text-[11px]">
              <span className="font-mono font-semibold text-amber-900 dark:text-amber-300">
                Audit Diff vs. Previous Snapshot ({diffEntries.length} changed{" "}
                {diffEntries.length === 1 ? "field" : "fields"})
              </span>
              <button
                type="button"
                onClick={() => setShowDiff(false)}
                className="text-amber-700 dark:text-amber-400 hover:underline cursor-pointer"
              >
                Close
              </button>
            </div>
            {diffEntries.length === 0 ? (
              <div className="px-2.5 py-2 text-xs text-slate-600 dark:text-zinc-400">
                Payload is identical to the previous response snapshot.
              </div>
            ) : (
              <table className="w-full text-left text-[11px] font-mono">
                <thead className="bg-white/70 dark:bg-[#111113] border-b border-slate-200 dark:border-zinc-800 text-slate-500 dark:text-zinc-400">
                  <tr>
                    <th className="px-2.5 py-1 font-semibold w-44">Field</th>
                    <th className="px-2.5 py-1 font-semibold">Previous</th>
                    <th className="px-2.5 py-1 font-semibold">Current</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200/70 dark:divide-zinc-800">
                  {diffEntries.map((d) => (
                    <tr key={d.key}>
                      <td className="px-2.5 py-1 font-semibold text-[#002B5B] dark:text-[#38BDF8]">
                        {d.key}
                      </td>
                      <td className="px-2.5 py-1 text-rose-700 dark:text-rose-400 break-all">
                        {d.before.slice(0, 140)}
                      </td>
                      <td className="px-2.5 py-1 text-emerald-700 dark:text-emerald-400 break-all">
                        {d.after.slice(0, 140)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        )}

        {/* Loading Skeleton */}
        {loading && (
          <div className="space-y-2">
            <Skeleton className="h-6 w-56" />
            <Skeleton className="h-36 w-full" />
          </div>
        )}

        {/* Diagnostic Error Alert */}
        {!loading && error && (
          <Alert variant="destructive" title={`${error.title} (${error.durationMs} ms)`}>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mt-1">
              <span>{error.detail}</span>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => void handleAutoDiscover()}
                className="shrink-0 gap-1.5"
              >
                <Compass className="h-3.5 w-3.5" strokeWidth={1.5} />
                <span>Auto-Discover Root</span>
              </Button>
            </div>
          </Alert>
        )}

        {/* Response Payload */}
        {!loading && payload && (
          <div className="space-y-4">
            {viewMode === "raw" ? (
              <JsonHighlighter data={payload} />
            ) : (
              <>
                {/* 1. ALPS Profile View (/profile) */}
                {alpsDescriptors && (
                  <div className="space-y-2">
                    <div className="flex items-center gap-1.5">
                      <FileCode2
                        className="h-3.5 w-3.5 text-[#002B5B] dark:text-[#38BDF8]"
                        strokeWidth={1.5}
                      />
                      <h2 className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-zinc-400">
                        ALPS Resource Descriptors (v{payload.alps?.version || "1.0"})
                      </h2>
                    </div>
                    <div className="overflow-x-auto border border-slate-200 dark:border-zinc-800 rounded-[4px]">
                      <table className="w-full text-left text-xs">
                        <thead className="bg-[#F8FAFC] dark:bg-[#18181B] border-b border-slate-200 dark:border-zinc-800 text-[11px] text-slate-500 dark:text-zinc-400">
                          <tr>
                            <th className="px-2.5 py-1.5 font-semibold">Descriptor ID / Name</th>
                            <th className="px-2.5 py-1.5 font-semibold">Type</th>
                            <th className="px-2.5 py-1.5 font-semibold">Fields / Transitions</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 dark:divide-zinc-800/70">
                          {alpsDescriptors.map((desc, idx) => (
                            <tr key={desc.id || desc.name || idx}>
                              <td className="px-2.5 py-2 font-mono font-semibold text-slate-900 dark:text-zinc-100">
                                {desc.id || desc.name || "descriptor"}
                              </td>
                              <td className="px-2.5 py-2">
                                <Badge variant="outline" className="font-mono text-[10px]">
                                  {desc.type || "SEMANTIC"}
                                </Badge>
                              </td>
                              <td className="px-2.5 py-2 font-mono text-[11px] text-slate-600 dark:text-zinc-300">
                                {desc.descriptor && desc.descriptor.length > 0
                                  ? desc.descriptor
                                      .map((d) => d.name || d.id)
                                      .filter(Boolean)
                                      .join(", ")
                                  : desc.href || "—"}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}

                {/* 2. Embedded Collection Tables (_embedded) */}
                {embeddedEntries.map(([collectionName, items]) => {
                  const columns = Array.from(
                    new Set(
                      items.flatMap((row) =>
                        Object.keys(row).filter((k) => k !== "_links" && k !== "_embedded")
                      )
                    )
                  ).slice(0, 7);

                  const filteredItems = embeddedFilter.trim()
                    ? items.filter((row) =>
                        columns.some((col) =>
                          String(row[col] ?? "")
                            .toLowerCase()
                            .includes(embeddedFilter.trim().toLowerCase())
                        )
                      )
                    : items;

                  return (
                    <div key={collectionName} className="space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h2 className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-zinc-400">
                          Embedded Collection:{" "}
                          <span className="font-mono text-slate-800 dark:text-zinc-200">
                            {collectionName}
                          </span>{" "}
                          ({filteredItems.length}
                          {embeddedFilter.trim() ? ` / ${items.length}` : ""})
                        </h2>

                        <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                          {items.length > 0 && (
                            <div className="relative">
                              <Search
                                className="h-3 w-3 text-slate-400 absolute left-2 top-1/2 -translate-y-1/2 pointer-events-none"
                                strokeWidth={1.75}
                              />
                              <input
                                type="text"
                                value={embeddedFilter}
                                onChange={(e) => setEmbeddedFilter(e.target.value)}
                                placeholder="Quick filter page..."
                                className="h-6 pl-6 pr-2 w-36 rounded-[3px] border border-slate-200 dark:border-zinc-700 bg-white dark:bg-[#111113] text-slate-800 dark:text-zinc-200 text-[11px] focus:outline-none focus:ring-1 focus:ring-[#002B5B]"
                              />
                            </div>
                          )}
                          {payload.page && (
                            <>
                              <select
                                aria-label="Sort field"
                                value={sortField}
                                onChange={(e) => applyCollectionQuery({ sort: e.target.value })}
                                className="h-6 rounded-[3px] border border-slate-200 dark:border-zinc-700 bg-white dark:bg-[#111113] text-slate-700 dark:text-zinc-200 px-1.5 font-mono text-[10.5px]"
                              >
                                <option value="">Sort: Default</option>
                                {columns.map((c) => (
                                  <option key={c} value={c}>
                                    {c}
                                  </option>
                                ))}
                              </select>

                              {sortField && (
                                <Button
                                  type="button"
                                  size="sm"
                                  variant="outline"
                                  onClick={() =>
                                    applyCollectionQuery({
                                      dir: sortDir === "asc" ? "desc" : "asc",
                                    })
                                  }
                                  className="h-6 px-1.5 font-mono text-[10px]"
                                >
                                  {sortDir.toUpperCase()}
                                </Button>
                              )}

                              <select
                                aria-label="Page size"
                                value={payload.page.size}
                                onChange={(e) =>
                                  applyCollectionQuery({ size: Number(e.target.value) })
                                }
                                className="h-6 rounded-[3px] border border-slate-200 dark:border-zinc-700 bg-white dark:bg-[#111113] text-slate-700 dark:text-zinc-200 px-1.5 font-mono text-[10.5px]"
                              >
                                {[10, 20, 50].map((sz) => (
                                  <option key={sz} value={sz}>
                                    Size: {sz}
                                  </option>
                                ))}
                              </select>
                            </>
                          )}

                          {supportsSummaryProjection && (
                            <Button
                              type="button"
                              size="sm"
                              variant={projection === "summary" ? "default" : "outline"}
                              onClick={() =>
                                applyCollectionQuery({
                                  proj: projection === "summary" ? "" : "summary",
                                })
                              }
                              className="h-6 px-2 text-[10.5px] font-mono"
                              title="Toggle Spring Data REST ?projection=summary"
                            >
                              {projection === "summary" ? "Projection: summary" : "Full Entity"}
                            </Button>
                          )}

                          {items.length > 0 && (
                            <Button
                              type="button"
                              size="sm"
                              variant="outline"
                              onClick={() => exportEmbeddedToCsv(collectionName, items)}
                              className="h-6 px-2 text-[10.5px] gap-1"
                              title="Export current rows to CSV"
                            >
                              <Download className="h-3 w-3" strokeWidth={1.5} />
                              <span>CSV</span>
                            </Button>
                          )}

                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            onClick={() =>
                              downloadBlob(
                                `${collectionName}.hal.json`,
                                JSON.stringify(payload, null, 2),
                                "application/json"
                              )
                            }
                            className="h-6 px-2 text-[10.5px] gap-1"
                            title="Download raw HAL/JSON response"
                          >
                            <Download className="h-3 w-3" strokeWidth={1.5} />
                            <span>JSON</span>
                          </Button>
                        </div>
                      </div>

                      {items.length === 0 ? (
                        <div className="p-3 text-xs text-slate-500 dark:text-zinc-400 bg-[#F8FAFC] dark:bg-[#09090B] border border-slate-200 dark:border-zinc-800 rounded-[4px]">
                          Collection is empty.
                        </div>
                      ) : (
                        <div className="overflow-x-auto border border-slate-200 dark:border-zinc-800 rounded-[4px]">
                          <table className="w-full text-left text-xs">
                            <thead className="bg-[#F8FAFC] dark:bg-[#18181B] border-b border-slate-200 dark:border-zinc-800 text-[11px] text-slate-500 dark:text-zinc-400">
                              <tr>
                                {columns.map((col) => {
                                  const isSorted = sortField === col;
                                  return (
                                    <th
                                      key={col}
                                      className="px-2.5 py-1.5 font-mono font-semibold whitespace-nowrap"
                                    >
                                      {payload.page ? (
                                        <button
                                          type="button"
                                          onClick={() =>
                                            applyCollectionQuery({
                                              sort: col,
                                              dir: isSorted && sortDir === "asc" ? "desc" : "asc",
                                            })
                                          }
                                          className={cn(
                                            "inline-flex items-center gap-1 hover:text-slate-900 dark:hover:text-zinc-100 cursor-pointer",
                                            isSorted && "text-[#002B5B] dark:text-[#38BDF8]"
                                          )}
                                          title={`Server-side sort by ${col}`}
                                        >
                                          <span>{col}</span>
                                          {isSorted &&
                                            (sortDir === "asc" ? (
                                              <ArrowUp className="h-3 w-3" strokeWidth={2} />
                                            ) : (
                                              <ArrowDown className="h-3 w-3" strokeWidth={2} />
                                            ))}
                                        </button>
                                      ) : (
                                        col
                                      )}
                                    </th>
                                  );
                                })}
                                <th className="px-2.5 py-1.5 font-semibold text-right whitespace-nowrap">
                                  HATEOAS
                                </th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100 dark:divide-zinc-800/70">
                              {filteredItems.map((item, rowIdx) => {
                                const itemLinks = item._links as
                                  Record<string, HalLink> | undefined;
                                const selfHref = itemLinks?.self?.href;
                                return (
                                  <tr
                                    key={selfHref || rowIdx}
                                    onClick={() => selfHref && navigateTo(selfHref)}
                                    title={
                                      selfHref
                                        ? `Click to inspect ${normalizeHalHref(selfHref)}`
                                        : undefined
                                    }
                                    className={cn(
                                      "group transition-colors",
                                      selfHref &&
                                        "cursor-pointer hover:bg-[#F1F5F9]/90 dark:hover:bg-[#18181B] hover:shadow-[inset_2px_0_0_0_#002B5B] dark:hover:shadow-[inset_2px_0_0_0_#38BDF8]"
                                    )}
                                  >
                                    {columns.map((col) => {
                                      const rawVal = item[col];
                                      const strVal = typeof rawVal === "string" ? rawVal : null;
                                      const isKnownStatus = Boolean(
                                        strVal && getStatusMeta(strVal)
                                      );
                                      return (
                                        <td
                                          key={col}
                                          className="px-2.5 py-1.5 font-mono text-[11.5px] text-slate-800 dark:text-zinc-200 max-w-[220px] truncate"
                                          title={String(rawVal ?? "")}
                                        >
                                          {isKnownStatus && strVal ? (
                                            <StatusBadge status={strVal} />
                                          ) : (
                                            formatCellValue(rawVal)
                                          )}
                                        </td>
                                      );
                                    })}
                                    <td
                                      className="px-2.5 py-1.5 text-right whitespace-nowrap"
                                      onClick={(e) => e.stopPropagation()}
                                    >
                                      {selfHref ? (
                                        <div className="inline-flex items-center gap-1.5">
                                          <Button
                                            type="button"
                                            variant="outline"
                                            size="sm"
                                            onClick={() => navigateTo(selfHref)}
                                            className="h-6 px-2 text-[11px] gap-1"
                                          >
                                            <span>Inspect</span>
                                            <ExternalLink
                                              className="h-2.5 w-2.5"
                                              strokeWidth={1.5}
                                            />
                                          </Button>
                                          <ChevronRight
                                            className="h-3.5 w-3.5 text-slate-300 dark:text-zinc-600 group-hover:text-[#002B5B] dark:group-hover:text-[#38BDF8] group-hover:translate-x-0.5 transition-all"
                                            strokeWidth={1.75}
                                          />
                                        </div>
                                      ) : (
                                        <span className="text-[11px] text-slate-400">—</span>
                                      )}
                                    </td>
                                  </tr>
                                );
                              })}
                            </tbody>
                          </table>
                        </div>
                      )}
                    </div>
                  );
                })}

                {/* 3. Single Resource Properties Table */}
                {singleResourceFields.length > 0 && (
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <h2 className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-zinc-400">
                        Resource Properties ({singleResourceFields.length})
                      </h2>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={handlePreparePatch}
                        className="h-6 px-2 text-[10.5px] gap-1"
                        title="Load editable JSON properties into PATCH payload editor"
                      >
                        <Pencil className="h-3 w-3" strokeWidth={1.5} />
                        <span>Prepare PATCH</span>
                      </Button>
                    </div>
                    <div className="overflow-x-auto border border-slate-200 dark:border-zinc-800 rounded-[4px]">
                      <table className="w-full text-left text-xs">
                        <tbody className="divide-y divide-slate-100 dark:divide-zinc-800/70">
                          {singleResourceFields.map(([key, val]) => {
                            const strVal = typeof val === "string" ? val : null;
                            const isKnownStatus = Boolean(strVal && getStatusMeta(strVal));
                            return (
                              <tr key={key}>
                                <td className="px-2.5 py-1.5 font-mono font-semibold text-[#002B5B] dark:text-[#38BDF8] w-56 align-top">
                                  {key}
                                </td>
                                <td className="px-2.5 py-1.5 font-mono text-[11.5px] text-slate-800 dark:text-zinc-200 break-all">
                                  {isKnownStatus && strVal ? (
                                    <StatusBadge status={strVal} />
                                  ) : typeof val === "object" && val !== null ? (
                                    JSON.stringify(val)
                                  ) : (
                                    formatCellValue(val)
                                  )}
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </>
            )}

            {/* 4. HATEOAS Pagination Controls (page + _links.first/prev/next/last) */}
            {payload.page && (
              <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-slate-200 dark:border-zinc-800 text-xs">
                <span className="font-mono text-[11px] text-slate-500 dark:text-zinc-400 tabular-nums">
                  Page {payload.page.number + 1} of {Math.max(1, payload.page.totalPages)} ·{" "}
                  {payload.page.totalElements} total elements (size {payload.page.size})
                </span>
                <div className="flex items-center gap-1">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={!pageLinks.first}
                    onClick={() => pageLinks.first && navigateTo(pageLinks.first)}
                    aria-label="First page"
                    className="h-7 px-2"
                  >
                    <ChevronsLeft className="h-3.5 w-3.5" strokeWidth={1.5} />
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={!pageLinks.prev}
                    onClick={() => pageLinks.prev && navigateTo(pageLinks.prev)}
                    aria-label="Previous page"
                    className="h-7 px-2 gap-1"
                  >
                    <ChevronLeft className="h-3.5 w-3.5" strokeWidth={1.5} />
                    <span>Prev</span>
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={!pageLinks.next}
                    onClick={() => pageLinks.next && navigateTo(pageLinks.next)}
                    aria-label="Next page"
                    className="h-7 px-2 gap-1"
                  >
                    <span>Next</span>
                    <ChevronRight className="h-3.5 w-3.5" strokeWidth={1.5} />
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={!pageLinks.last}
                    onClick={() => pageLinks.last && navigateTo(pageLinks.last)}
                    aria-label="Last page"
                    className="h-7 px-2"
                  >
                    <ChevronsRight className="h-3.5 w-3.5" strokeWidth={1.5} />
                  </Button>
                </div>
              </div>
            )}

            {/* 5. Interactive URI Template /search Parameter Builder */}
            {activeTemplate && (
              <form
                onSubmit={executeTemplateQuery}
                className="p-3 rounded-[4px] border border-[#002B5B]/25 dark:border-[#38BDF8]/30 bg-[#EFF6FF]/60 dark:bg-[#0A4D96]/15 space-y-2.5 text-xs"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 font-mono font-semibold text-[#002B5B] dark:text-[#38BDF8]">
                    <Filter className="h-3.5 w-3.5" strokeWidth={1.75} />
                    <span>Query Builder: {activeTemplate.rel}</span>
                    <span className="text-[10.5px] font-normal text-slate-500 dark:text-zinc-400">
                      ({activeTemplate.baseHref})
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveTemplate(null)}
                    className="text-slate-400 hover:text-slate-700 dark:hover:text-zinc-200 cursor-pointer"
                    aria-label="Close query builder"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>

                <div className="flex flex-wrap items-end gap-2">
                  {activeTemplate.params.map((param) => (
                    <div key={param} className="space-y-1 min-w-[160px] flex-1 max-w-[240px]">
                      <label className="block font-mono text-[10.5px] font-semibold text-slate-600 dark:text-zinc-300">
                        ?{param}=
                      </label>
                      <Input
                        value={templateValues[param] || ""}
                        onChange={(e) =>
                          setTemplateValues((prev) => ({ ...prev, [param]: e.target.value }))
                        }
                        placeholder={`Enter ${param}...`}
                        className="h-7 text-xs font-mono bg-white dark:bg-[#111113]"
                      />
                    </div>
                  ))}
                  <Button type="submit" size="sm" className="h-7 gap-1">
                    <Play className="h-3 w-3" strokeWidth={1.75} />
                    <span>Execute Query</span>
                  </Button>
                </div>
              </form>
            )}

            {/* 6. Hypermedia Links (_links) */}
            {links.length > 0 && (
              <div className="space-y-1.5">
                <h2 className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-zinc-400">
                  Hypermedia Links (_links · {links.length})
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {links.map((link) => (
                    <div
                      key={`${link.rel}-${link.href}`}
                      className="px-2.5 py-2 bg-[#F8FAFC] dark:bg-[#18181B] border border-slate-200 dark:border-zinc-800 rounded-[4px] flex items-center justify-between gap-2 text-xs"
                    >
                      <div className="flex items-center gap-1.5 min-w-0">
                        <LinkIcon
                          className="h-3.5 w-3.5 text-[#002B5B] dark:text-[#38BDF8] shrink-0"
                          strokeWidth={1.5}
                        />
                        <span className="font-mono font-semibold text-slate-800 dark:text-zinc-200 truncate">
                          {link.rel}
                        </span>
                        {link.templated && (
                          <span className="text-[10px] font-mono text-amber-600 dark:text-amber-400">
                            {"{?…}"}
                          </span>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => handleTemplateLinkClick(link)}
                        className="inline-flex items-center gap-1 font-mono text-[11px] px-2 py-0.5 rounded-[3px] border border-slate-200 dark:border-zinc-700 bg-white dark:bg-[#111113] text-slate-700 dark:text-zinc-200 hover:bg-[#EFF6FF] hover:text-[#002B5B] dark:hover:bg-[#0A4D96]/30 dark:hover:text-[#38BDF8] transition-colors cursor-pointer max-w-[240px]"
                        title={`GET ${normalizeHalHref(link.href)}`}
                      >
                        <span className="truncate">{normalizeHalHref(link.href)}</span>
                        <ExternalLink
                          className="h-2.5 w-2.5 shrink-0 opacity-60"
                          strokeWidth={1.5}
                        />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* 7. In-Session Audit Probe Log */}
            {probeLog.length > 1 && (
              <div className="pt-2 border-t border-slate-200 dark:border-zinc-800 space-y-1.5">
                <div className="flex items-center gap-1.5 text-[10.5px] font-semibold uppercase tracking-wider text-slate-500 dark:text-zinc-400">
                  <History className="h-3 w-3" strokeWidth={1.75} />
                  <span>Recent Probes ({probeLog.length})</span>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {probeLog.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => navigateTo(p.endpoint)}
                      className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-[3px] border border-slate-200 dark:border-zinc-800 bg-[#F8FAFC] dark:bg-[#18181B] hover:border-[#002B5B] dark:hover:border-[#38BDF8] font-mono text-[10.5px] text-slate-700 dark:text-zinc-300 transition-colors cursor-pointer"
                    >
                      <span className="font-semibold text-[#002B5B] dark:text-[#38BDF8]">
                        {p.method}
                      </span>
                      <span className="max-w-[180px] truncate">{p.endpoint}</span>
                      <span className="text-emerald-600 dark:text-emerald-400">{p.status}</span>
                      <span className="text-slate-400">{p.durationMs}ms</span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
