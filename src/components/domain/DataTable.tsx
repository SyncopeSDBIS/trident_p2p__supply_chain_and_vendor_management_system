import React, { useMemo, useState } from "react";
import {
  Column,
  ColumnDef,
  ColumnFiltersState,
  FilterFn,
  VisibilityState,
  flexRender,
  getCoreRowModel,
  getFacetedUniqueValues,
  getFilteredRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  SortingState,
  useReactTable,
} from "@tanstack/react-table";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useUiStore } from "@/store/useUiStore";
import { TridentEmptyState, EmptyStateAction } from "@/components/ui/TridentEmptyState";
import { StatusBadge } from "@/components/domain/StatusBadge";
import { useMetadataDictionary } from "@/hooks/useMetadataDictionary";
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  Eye,
  EyeOff,
  Filter,
  RotateCcw,
  Search,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";

interface DynamicColumnFilterValue {
  text?: string;
  selected?: string[];
  min?: string;
  max?: string;
}

function normalizeCellText(value: unknown): string {
  if (value === null || value === undefined) return "";
  if (typeof value === "string" || typeof value === "number" || typeof value === "boolean") {
    return String(value);
  }
  if (Array.isArray(value)) return value.join(", ");
  if (typeof value === "object") {
    const obj = value as Record<string, unknown>;
    if ("value" in obj) return String(obj.value ?? "");
    return JSON.stringify(obj);
  }
  return String(value);
}

const dynamicColumnFilterFn: FilterFn<unknown> = (row, columnId, filterValue) => {
  const f = filterValue as DynamicColumnFilterValue | string | undefined;
  if (!f) return true;

  const raw = row.getValue(columnId);
  const strVal = normalizeCellText(raw);

  if (typeof f === "string") {
    return strVal.toLowerCase().includes(f.toLowerCase());
  }

  if (f.selected && f.selected.length > 0) {
    if (!f.selected.includes(strVal)) return false;
  }

  if (f.text && f.text.trim() !== "") {
    if (!strVal.toLowerCase().includes(f.text.trim().toLowerCase())) return false;
  }

  const hasMin = f.min !== undefined && f.min.trim() !== "";
  const hasMax = f.max !== undefined && f.max.trim() !== "";
  if (hasMin || hasMax) {
    const num = typeof raw === "number" ? raw : Number(strVal);
    if (Number.isNaN(num)) return false;
    if (hasMin && num < Number(f.min)) return false;
    if (hasMax && num > Number(f.max)) return false;
  }

  return true;
};

function hasActiveFilter(val: unknown): boolean {
  if (!val) return false;
  if (typeof val === "string") return val.trim().length > 0;
  const f = val as DynamicColumnFilterValue;
  return Boolean(
    (f.text && f.text.trim()) ||
      (f.selected && f.selected.length > 0) ||
      (f.min && f.min.trim()) ||
      (f.max && f.max.trim())
  );
}

function formatActiveFilterSummary(val: unknown): string {
  if (typeof val === "string") return val;
  const f = val as DynamicColumnFilterValue;
  const parts: string[] = [];
  if (f.selected && f.selected.length > 0) {
    parts.push(
      f.selected.length <= 2 ? f.selected.join(", ") : `${f.selected.length} selected`
    );
  }
  if (f.text && f.text.trim()) parts.push(`"${f.text.trim()}"`);
  if ((f.min && f.min.trim()) || (f.max && f.max.trim())) {
    parts.push(`${f.min?.trim() || "−∞"}..${f.max?.trim() || "+∞"}`);
  }
  return parts.join(" · ");
}

function ColumnHeaderFilterMenu<TData, TValue>({
  column,
  label,
}: {
  column: Column<TData, TValue>;
  label: string;
}) {
  const { getStatusMeta } = useMetadataDictionary();
  const currentFilter = (column.getFilterValue() as DynamicColumnFilterValue | undefined) ?? {};
  const isFiltered = hasActiveFilter(currentFilter);
  const sortState = column.getIsSorted();

  const { uniqueEntries, isNumericColumn } = useMemo(() => {
    const faceted = column.getFacetedUniqueValues();
    const entries: Array<[string, number]> = [];
    let numericHits = 0;
    let totalNonEmpty = 0;

    faceted.forEach((count, rawKey) => {
      const key = normalizeCellText(rawKey);
      if (key !== "") {
        totalNonEmpty++;
        if (typeof rawKey === "number" || (!Number.isNaN(Number(key)) && key.trim() !== "")) {
          numericHits++;
        }
        entries.push([key, count]);
      }
    });

    entries.sort((a, b) => a[0].localeCompare(b[0]));
    return {
      uniqueEntries: entries,
      isNumericColumn: totalNonEmpty > 0 && numericHits / totalNonEmpty >= 0.8,
    };
  }, [column, column.getFacetedUniqueValues()]);

  const updateFilter = (patch: Partial<DynamicColumnFilterValue>) => {
    const next: DynamicColumnFilterValue = { ...currentFilter, ...patch };
    if (!hasActiveFilter(next)) {
      column.setFilterValue(undefined);
    } else {
      column.setFilterValue(next);
    }
  };

  const toggleFacetValue = (value: string) => {
    const prev = currentFilter.selected ?? [];
    const next = prev.includes(value) ? prev.filter((v) => v !== value) : [...prev, value];
    updateFilter({ selected: next.length > 0 ? next : undefined });
  };

  const showFacets = !isNumericColumn && uniqueEntries.length > 0 && uniqueEntries.length <= 20;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          onClick={(e) => e.stopPropagation()}
          aria-label={`Filter and sort ${label}`}
          title={`Filter / sort ${label}`}
          className={cn(
            "inline-flex items-center justify-center h-5 w-5 rounded-[3px] transition-colors shrink-0 cursor-pointer",
            isFiltered
              ? "bg-[#002B5B] text-white dark:bg-[#38BDF8] dark:text-[#020711]"
              : "text-slate-400 hover:text-slate-700 hover:bg-slate-200/70 dark:text-zinc-500 dark:hover:text-zinc-200 dark:hover:bg-zinc-800"
          )}
        >
          <Filter className="h-3 w-3" strokeWidth={1.75} />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="start"
        className="w-64 p-2.5 space-y-2.5 text-xs font-normal normal-case tracking-normal"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Sort Controls */}
        <div className="space-y-1">
          <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 dark:text-zinc-500">
            Sort · {label}
          </div>
          <div className="grid grid-cols-2 gap-1">
            <button
              type="button"
              onClick={() => column.toggleSorting(false)}
              className={cn(
                "flex items-center justify-center gap-1 h-7 rounded-[4px] border text-[11px] font-medium cursor-pointer transition-colors",
                sortState === "asc"
                  ? "bg-[#002B5B] text-white border-[#002B5B]"
                  : "border-slate-200 dark:border-zinc-700 bg-white dark:bg-[#111113] text-slate-700 dark:text-zinc-200 hover:bg-slate-100 dark:hover:bg-zinc-800"
              )}
            >
              <ArrowUp className="h-3 w-3" strokeWidth={1.75} />
              <span>Ascending</span>
            </button>
            <button
              type="button"
              onClick={() => column.toggleSorting(true)}
              className={cn(
                "flex items-center justify-center gap-1 h-7 rounded-[4px] border text-[11px] font-medium cursor-pointer transition-colors",
                sortState === "desc"
                  ? "bg-[#002B5B] text-white border-[#002B5B]"
                  : "border-slate-200 dark:border-zinc-700 bg-white dark:bg-[#111113] text-slate-700 dark:text-zinc-200 hover:bg-slate-100 dark:hover:bg-zinc-800"
              )}
            >
              <ArrowDown className="h-3 w-3" strokeWidth={1.75} />
              <span>Descending</span>
            </button>
          </div>
          {sortState && (
            <button
              type="button"
              onClick={() => column.clearSorting()}
              className="w-full text-[11px] text-slate-500 hover:text-slate-900 dark:text-zinc-400 dark:hover:text-zinc-100 underline cursor-pointer pt-0.5"
            >
              Clear sort
            </button>
          )}
        </div>

        {/* Dynamic Filter Controls */}
        <div className="border-t border-slate-200 dark:border-zinc-800 pt-2 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 dark:text-zinc-500">
              Filter Values
            </span>
            {isFiltered && (
              <button
                type="button"
                onClick={() => column.setFilterValue(undefined)}
                className="text-[10.5px] text-rose-600 dark:text-rose-400 hover:underline cursor-pointer"
              >
                Clear
              </button>
            )}
          </div>

          {/* Text Contains Filter (works on any column) */}
          <Input
            value={currentFilter.text ?? ""}
            onChange={(e) => updateFilter({ text: e.target.value })}
            onKeyDown={(e) => e.stopPropagation()}
            placeholder={`Contains in ${label}...`}
            className="h-7 text-xs"
          />

          {/* Auto-detected Numeric Range Filter */}
          {isNumericColumn && (
            <div className="grid grid-cols-2 gap-1.5">
              <Input
                type="number"
                value={currentFilter.min ?? ""}
                onChange={(e) => updateFilter({ min: e.target.value })}
                onKeyDown={(e) => e.stopPropagation()}
                placeholder="Min"
                className="h-7 text-xs font-mono"
              />
              <Input
                type="number"
                value={currentFilter.max ?? ""}
                onChange={(e) => updateFilter({ max: e.target.value })}
                onKeyDown={(e) => e.stopPropagation()}
                placeholder="Max"
                className="h-7 text-xs font-mono"
              />
            </div>
          )}

          {/* Auto-discovered Faceted Unique Values (Zero Hardcoding) */}
          {showFacets && (
            <div className="max-h-40 overflow-y-auto space-y-0.5 border border-slate-200 dark:border-zinc-800 rounded-[4px] p-1 bg-[#F8FAFC] dark:bg-[#09090B]">
              {uniqueEntries.map(([val, count]) => {
                const checked = (currentFilter.selected ?? []).includes(val);
                const statusMeta = getStatusMeta(val);
                return (
                  <label
                    key={val}
                    className="flex items-center justify-between gap-2 px-1.5 py-1 rounded-[3px] hover:bg-slate-200/60 dark:hover:bg-zinc-800/70 cursor-pointer text-[11.5px]"
                  >
                    <span className="flex items-center gap-1.5 min-w-0">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleFacetValue(val)}
                        className="h-3.5 w-3.5 rounded-[2px] accent-[#002B5B] shrink-0 cursor-pointer"
                      />
                      <span className="truncate text-slate-800 dark:text-zinc-200">
                        {statusMeta ? statusMeta.label : val}
                      </span>
                    </span>
                    <span className="font-mono text-[10px] text-slate-400 dark:text-zinc-500 shrink-0 tabular-nums">
                      {count}
                    </span>
                  </label>
                );
              })}
            </div>
          )}
        </div>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export interface ExternalScopedFilter {
  columnId: string;
  value: string;
  label?: string;
  onClear?: () => void;
}

interface DataTableProps<TData, TValue> {
  columns: ColumnDef<TData, TValue>[];
  data: TData[];
  loading?: boolean;
  searchPlaceholder?: string;
  onRowClick?: (row: TData) => void;
  bulkActions?: {
    label: string;
    action: (selectedRows: TData[]) => void;
  }[];
  enableRowSelection?: boolean;
  stickyFirstAndLast?: boolean;
  externalScopedFilters?: ExternalScopedFilter[];
  emptyState?: React.ReactNode;
  emptyTag?: string;
  emptyTitle?: string;
  emptyDescription?: string;
  emptyPrimaryAction?: EmptyStateAction;
  emptySecondaryAction?: EmptyStateAction;
}

export function DataTable<TData, TValue>({
  columns,
  data,
  loading = false,
  searchPlaceholder = "Filter records...",
  onRowClick,
  bulkActions,
  enableRowSelection = false,
  stickyFirstAndLast = true,
  externalScopedFilters,
  emptyState,
  emptyTitle,
  emptyDescription,
  emptyPrimaryAction,
  emptySecondaryAction,
}: DataTableProps<TData, TValue>) {
  const [sorting, setSorting] = useState<SortingState>([]);
  const [columnFilters, setColumnFilters] = useState<ColumnFiltersState>([]);
  const [searchValue, setSearchValue] = useState("");
  const [globalFilter, setGlobalFilter] = useState("");
  const [rowSelection, setRowSelection] = useState({});
  const [unhiddenScopedCols, setUnhiddenScopedCols] = useState<Record<string, boolean>>({});
  const { tableDensity } = useUiStore();
  const { getStatusMeta } = useMetadataDictionary();

  React.useEffect(() => {
    const timer = setTimeout(() => {
      setGlobalFilter(searchValue);
    }, 200);
    return () => clearTimeout(timer);
  }, [searchValue]);

  const hasBulk = enableRowSelection || (bulkActions && bulkActions.length > 0);

  const effectiveColumns = useMemo<ColumnDef<TData, TValue>[]>(() => {
    const enhanced = columns.map((col) => {
      const hasAccessor = "accessorKey" in col || "accessorFn" in col;
      if (!hasAccessor) return col;
      return {
        ...col,
        enableSorting: col.enableSorting ?? true,
        enableColumnFilter: col.enableColumnFilter ?? true,
        filterFn: col.filterFn ?? (dynamicColumnFilterFn as FilterFn<TData>),
      };
    });

    const selectCol: ColumnDef<TData, TValue> = {
      id: "__select",
      enableSorting: false,
      enableColumnFilter: false,
      header: ({ table }) => (
        <input
          type="checkbox"
          aria-label="Select all rows"
          checked={table.getIsAllPageRowsSelected()}
          onChange={table.getToggleAllPageRowsSelectedHandler()}
          className="h-3.5 w-3.5 rounded-[2px] border-slate-300 dark:border-zinc-700 accent-[#002B5B] cursor-pointer"
        />
      ),
      cell: ({ row }) => (
        <input
          type="checkbox"
          aria-label="Select row"
          checked={row.getIsSelected()}
          disabled={!row.getCanSelect()}
          onChange={row.getToggleSelectedHandler()}
          onClick={(e) => e.stopPropagation()}
          className="h-3.5 w-3.5 rounded-[2px] border-slate-300 dark:border-zinc-700 accent-[#002B5B] cursor-pointer"
        />
      ),
    };
    const hasRowClick = Boolean(onRowClick);

    const rowCueCol: ColumnDef<TData, TValue> = {
      id: "__rowCue",
      enableSorting: false,
      enableColumnFilter: false,
      header: () => <span className="sr-only">Details</span>,
      cell: () => (
        <div className="flex items-center justify-end">
          <ChevronRight
            className="h-3.5 w-3.5 text-slate-300 dark:text-zinc-600 group-hover:text-[#002B5B] dark:group-hover:text-[#38BDF8] group-hover:translate-x-0.5 transition-all"
            strokeWidth={1.75}
            aria-hidden="true"
          />
        </div>
      ),
    };

    const withSelect = hasBulk ? [selectCol, ...enhanced] : enhanced;
    return hasRowClick ? [...withSelect, rowCueCol] : withSelect;
  }, [columns, hasBulk, onRowClick]);

  // Helper to resolve clean column header label by columnId
  const columnLabelMap = useMemo(() => {
    const map: Record<string, string> = {};
    for (const col of columns) {
      const colId =
        col.id ?? ("accessorKey" in col && typeof col.accessorKey === "string" ? col.accessorKey : undefined);
      if (colId) {
        map[colId] = typeof col.header === "string" ? col.header : colId;
      }
    }
    return map;
  }, [columns]);

  // Detect single-value exact facet filters (internal + external URL/page scopes)
  // to collapse redundant columns into a clean Enterprise Scoped View Header
  const scopedFilters = useMemo(() => {
    const items: Array<{
      columnId: string;
      label: string;
      value: string;
      source: "internal" | "external";
      onClear?: () => void;
    }> = [];

    for (const ext of externalScopedFilters ?? []) {
      if (ext.columnId && ext.value) {
        items.push({
          columnId: ext.columnId,
          label: ext.label ?? columnLabelMap[ext.columnId] ?? ext.columnId,
          value: ext.value,
          source: "external",
          onClear: ext.onClear,
        });
      }
    }

    for (const cf of columnFilters) {
      const val = cf.value as DynamicColumnFilterValue | undefined;
      if (
        val &&
        typeof val === "object" &&
        val.selected?.length === 1 &&
        !val.text?.trim() &&
        !val.min?.trim() &&
        !val.max?.trim()
      ) {
        if (!items.some((i) => i.columnId === cf.id)) {
          items.push({
            columnId: cf.id,
            label: columnLabelMap[cf.id] ?? cf.id,
            value: val.selected[0],
            source: "internal",
          });
        }
      }
    }

    return items;
  }, [columnFilters, externalScopedFilters, columnLabelMap]);

  const columnVisibility = useMemo<VisibilityState>(() => {
    const vis: VisibilityState = {};
    for (const scope of scopedFilters) {
      if (!unhiddenScopedCols[scope.columnId]) {
        vis[scope.columnId] = false;
      }
    }
    return vis;
  }, [scopedFilters, unhiddenScopedCols]);

  const table = useReactTable({
    data,
    columns: effectiveColumns,
    state: {
      sorting,
      columnFilters,
      globalFilter,
      rowSelection,
      columnVisibility,
    },
    onSortingChange: setSorting,
    onColumnFiltersChange: setColumnFilters,
    onGlobalFilterChange: setGlobalFilter,
    onRowSelectionChange: setRowSelection,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getFacetedUniqueValues: getFacetedUniqueValues(),
  });

  const selectedRows = table.getSelectedRowModel().rows.map((r) => r.original);
  const rowCellClass = tableDensity === "compact" ? "py-1 px-2.5 h-[34px]" : "py-2 px-3 h-[40px]";
  const visibleColCount = table.getVisibleLeafColumns().length || effectiveColumns.length;
  const activeFilters = columnFilters.filter((f) => hasActiveFilter(f.value));
  const scopedInternalIds = new Set(
    scopedFilters.filter((s) => s.source === "internal").map((s) => s.columnId)
  );
  const remainingActiveFilters = activeFilters.filter((f) => !scopedInternalIds.has(f.id));
  const hasAnyCriteria =
    Boolean(globalFilter) ||
    activeFilters.length > 0 ||
    sorting.length > 0 ||
    (externalScopedFilters?.length ?? 0) > 0;

  const resetAllCriteria = () => {
    setSearchValue("");
    setGlobalFilter("");
    setColumnFilters([]);
    setSorting([]);
    setUnhiddenScopedCols({});
    externalScopedFilters?.forEach((ext) => ext.onClear?.());
  };

  const severityAccentClass = (severity?: string) => {
    switch (severity) {
      case "success":
        return "border-l-emerald-500 bg-emerald-50/40 dark:bg-emerald-500/[0.06]";
      case "warning":
        return "border-l-amber-500 bg-amber-50/40 dark:bg-amber-500/[0.06]";
      case "destructive":
        return "border-l-rose-500 bg-rose-50/40 dark:bg-rose-500/[0.06]";
      case "info":
        return "border-l-sky-500 bg-sky-50/40 dark:bg-sky-500/[0.06]";
      default:
        return "border-l-[#002B5B] dark:border-l-[#38BDF8] bg-slate-50/80 dark:bg-zinc-900/60";
    }
  };

  return (
    <div className="space-y-2">
      {/* Toolbar: Search + Row Count + Reset */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2">
        <div className="relative flex-1 max-w-xs">
          <Search
            className="h-3.5 w-3.5 text-slate-400 dark:text-zinc-500 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none"
            strokeWidth={1.5}
          />
          <Input
            placeholder={searchPlaceholder}
            value={searchValue}
            onChange={(e) => setSearchValue(e.target.value)}
            className="h-7 pl-7 text-xs bg-white dark:bg-[#111113]"
          />
        </div>

        <div className="flex items-center gap-2 text-[11px] font-mono text-slate-500 dark:text-zinc-400 tabular-nums">
          {hasAnyCriteria && (
            <button
              type="button"
              onClick={resetAllCriteria}
              className="inline-flex items-center gap-1 text-[11px] font-sans font-medium text-[#002B5B] dark:text-[#38BDF8] hover:underline cursor-pointer"
            >
              <RotateCcw className="h-3 w-3" strokeWidth={1.5} />
              <span>Reset filters</span>
            </button>
          )}
          <span>
            {table.getFilteredRowModel().rows.length} / {data.length} rows
          </span>
        </div>
      </div>

      {/* Enterprise Scoped View Header — auto-collapses redundant single-value columns */}
      {scopedFilters.length > 0 && (
        <div className="space-y-1.5">
          {scopedFilters.map((scope) => {
            const statusMeta = getStatusMeta(scope.value);
            const isColShown = Boolean(unhiddenScopedCols[scope.columnId]);
            const filteredCount = table.getFilteredRowModel().rows.length;

            const handleClearScope = () => {
              setUnhiddenScopedCols((prev) => {
                const next = { ...prev };
                delete next[scope.columnId];
                return next;
              });
              if (scope.source === "external") {
                scope.onClear?.();
              } else {
                table.getColumn(scope.columnId)?.setFilterValue(undefined);
              }
            };

            return (
              <div
                key={`${scope.source}-${scope.columnId}`}
                className={cn(
                  "flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-[4px] border border-slate-200 dark:border-zinc-800 border-l-2",
                  severityAccentClass(statusMeta?.severity)
                )}
              >
                <div className="flex items-center gap-2 min-w-0 flex-wrap">
                  <span className="text-[10px] font-mono font-semibold uppercase tracking-wider text-slate-500 dark:text-zinc-400 shrink-0">
                    {scope.label}
                  </span>
                  {statusMeta ? (
                    <StatusBadge status={scope.value} />
                  ) : (
                    <span className="inline-flex items-center px-2 py-[3px] rounded-[4px] border border-[#002B5B]/20 bg-[#002B5B]/[0.07] text-[#002B5B] dark:border-sky-400/25 dark:bg-sky-500/10 dark:text-sky-300 text-[11px] font-mono font-semibold">
                      {scope.value}
                    </span>
                  )}
                  <span className="text-[11px] font-mono text-slate-500 dark:text-zinc-400 tabular-nums shrink-0">
                    {filteredCount} {filteredCount === 1 ? "record" : "records"}
                  </span>
                  {statusMeta?.description && (
                    <span className="hidden lg:inline text-[11.5px] text-slate-600 dark:text-zinc-400 truncate max-w-[460px] border-l border-slate-200 dark:border-zinc-700 pl-2">
                      {statusMeta.description}
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() =>
                      setUnhiddenScopedCols((prev) => ({
                        ...prev,
                        [scope.columnId]: !prev[scope.columnId],
                      }))
                    }
                    title={isColShown ? "Hide redundant column" : "Show column in grid"}
                    className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-[3px] text-[11px] font-medium text-slate-500 hover:text-slate-800 dark:text-zinc-400 dark:hover:text-zinc-100 hover:bg-slate-200/60 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
                  >
                    {isColShown ? (
                      <>
                        <EyeOff className="h-3 w-3" strokeWidth={1.75} />
                        <span>Hide col</span>
                      </>
                    ) : (
                      <>
                        <Eye className="h-3 w-3" strokeWidth={1.75} />
                        <span>Show col</span>
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={handleClearScope}
                    aria-label={`Clear ${scope.label} filter`}
                    className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-[3px] text-[11px] font-medium text-slate-600 hover:text-rose-700 dark:text-zinc-300 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-500/10 transition-colors cursor-pointer"
                  >
                    <X className="h-3 w-3" strokeWidth={1.75} />
                    <span>Clear</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Remaining Active Dynamic Column Filters Bar (multi-select / text / range) */}
      {remainingActiveFilters.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
          <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 dark:text-zinc-500">
            Active Filters:
          </span>
          {remainingActiveFilters.map((f) => (
            <span
              key={f.id}
              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-[3px] bg-[#EFF6FF] dark:bg-[#0A4D96]/30 text-[#002B5B] dark:text-[#38BDF8] border border-[#002B5B]/15 dark:border-[#38BDF8]/30 font-mono"
            >
              <span className="font-semibold">{columnLabelMap[f.id] ?? f.id}:</span>
              <span>{formatActiveFilterSummary(f.value)}</span>
              <button
                type="button"
                onClick={() => table.getColumn(f.id)?.setFilterValue(undefined)}
                aria-label={`Remove ${f.id} filter`}
                className="ml-0.5 hover:text-rose-600 dark:hover:text-rose-400 cursor-pointer"
              >
                <X className="h-3 w-3" strokeWidth={1.75} />
              </button>
            </span>
          ))}
        </div>
      )}

      {/* Docked Batch Action Bar */}
      {selectedRows.length > 0 && (
        <div className="flex items-center justify-between gap-2 bg-[#F1F5F9] dark:bg-[#18181B] border border-slate-200 dark:border-zinc-800 px-3 py-1.5 rounded-[4px] text-xs">
          <div className="flex items-center gap-2">
            <span className="font-mono font-semibold text-[#002B5B] dark:text-sky-300 tabular-nums">
              {selectedRows.length} selected
            </span>
            <button
              type="button"
              onClick={() => table.resetRowSelection()}
              className="text-[11px] text-slate-500 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-zinc-100 underline cursor-pointer"
            >
              Clear
            </button>
          </div>
          {bulkActions && bulkActions.length > 0 && (
            <div className="flex items-center gap-1.5">
              {bulkActions.map((ba) => (
                <Button
                  key={ba.label}
                  variant="outline"
                  size="sm"
                  className="h-6 text-[11px]"
                  onClick={() => ba.action(selectedRows)}
                >
                  {ba.label}
                </Button>
              ))}
            </div>
          )}
        </div>
      )}

      {/* High-Density Data Grid */}
      <div className="rounded-[4px] border border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#111113] overflow-hidden">
        <div className="max-h-[calc(100vh-260px)] overflow-auto">
          <Table>
            <TableHeader>
              {table.getHeaderGroups().map((headerGroup) => (
                <TableRow key={headerGroup.id} className="hover:bg-transparent">
                  {headerGroup.headers.map((header, idx) => {
                    const isFirst = stickyFirstAndLast && idx === 0;
                    const isLast = stickyFirstAndLast && idx === headerGroup.headers.length - 1;
                    const canSort = header.column.getCanSort();
                    const canFilter = header.column.getCanFilter();
                    const sortDir = header.column.getIsSorted();
                    const headerLabel =
                      typeof header.column.columnDef.header === "string"
                        ? header.column.columnDef.header
                        : header.column.id;

                    return (
                      <TableHead
                        key={header.id}
                        className={cn(
                          isFirst && "sticky left-0 z-30 bg-[#F1F5F9] dark:bg-[#18181B]",
                          isLast && "sticky right-0 z-30 bg-[#F1F5F9] dark:bg-[#18181B]"
                        )}
                      >
                        {header.isPlaceholder ? null : canSort || canFilter ? (
                          <div className="flex items-center justify-between gap-1.5">
                            {canSort ? (
                              <button
                                type="button"
                                onClick={header.column.getToggleSortingHandler()}
                                className={cn(
                                  "inline-flex items-center gap-1 text-left cursor-pointer select-none hover:text-slate-900 dark:hover:text-zinc-100 transition-colors",
                                  sortDir && "text-[#002B5B] dark:text-[#38BDF8] font-semibold"
                                )}
                                title={`Sort by ${headerLabel}`}
                              >
                                <span>
                                  {flexRender(
                                    header.column.columnDef.header,
                                    header.getContext()
                                  )}
                                </span>
                                {sortDir === "asc" ? (
                                  <ArrowUp className="h-3 w-3 shrink-0" strokeWidth={2} />
                                ) : sortDir === "desc" ? (
                                  <ArrowDown className="h-3 w-3 shrink-0" strokeWidth={2} />
                                ) : (
                                  <ArrowUpDown
                                    className="h-3 w-3 shrink-0 opacity-40"
                                    strokeWidth={1.5}
                                  />
                                )}
                              </button>
                            ) : (
                              <span>
                                {flexRender(
                                  header.column.columnDef.header,
                                  header.getContext()
                                )}
                              </span>
                            )}

                            {canFilter && (
                              <ColumnHeaderFilterMenu
                                column={header.column}
                                label={headerLabel}
                              />
                            )}
                          </div>
                        ) : (
                          flexRender(header.column.columnDef.header, header.getContext())
                        )}
                      </TableHead>
                    );
                  })}
                </TableRow>
              ))}
            </TableHeader>
            <TableBody>
              {loading ? (
                Array.from({ length: 6 }).map((_, idx) => (
                  <TableRow key={idx} className="hover:bg-transparent">
                    {effectiveColumns.map((_, colIdx) => (
                      <TableCell key={colIdx} className={rowCellClass}>
                        <Skeleton className="h-3.5 w-full" />
                      </TableCell>
                    ))}
                  </TableRow>
                ))
              ) : table.getRowModel().rows?.length ? (
                table.getRowModel().rows.map((row) => (
                  <TableRow
                    key={row.id}
                    data-state={row.getIsSelected() && "selected"}
                    onClick={() => onRowClick && onRowClick(row.original)}
                    title={onRowClick ? "Click to inspect details" : undefined}
                    className={cn(
                      "group transition-colors",
                      onRowClick &&
                        "cursor-pointer hover:bg-[#F1F5F9]/90 dark:hover:bg-[#18181B] hover:shadow-[inset_2px_0_0_0_#002B5B] dark:hover:shadow-[inset_2px_0_0_0_#38BDF8]"
                    )}
                  >
                    {row.getVisibleCells().map((cell, idx) => {
                      const isFirst = stickyFirstAndLast && idx === 0;
                      const isLast =
                        stickyFirstAndLast && idx === row.getVisibleCells().length - 1;
                      return (
                        <TableCell
                          key={cell.id}
                          className={cn(
                            rowCellClass,
                            isFirst &&
                              "sticky left-0 z-10 bg-white dark:bg-[#111113] group-hover:bg-[#F1F5F9] dark:group-hover:bg-[#18181B]",
                            isLast &&
                              "sticky right-0 z-10 bg-white dark:bg-[#111113] group-hover:bg-[#F1F5F9] dark:group-hover:bg-[#18181B]"
                          )}
                        >
                          {flexRender(cell.column.columnDef.cell, cell.getContext())}
                        </TableCell>
                      );
                    })}
                  </TableRow>
                ))
              ) : (
                <TableRow className="hover:bg-transparent">
                  <TableCell colSpan={visibleColCount} className="p-3">
                    {emptyState ? (
                      emptyState
                    ) : globalFilter || activeFilters.length > 0 ? (
                      <TridentEmptyState
                        variant="empty-search"
                        title={
                          globalFilter
                            ? `No records match "${globalFilter}".`
                            : "No records match active column filters."
                        }
                        description="Adjust active filter criteria or reset filters."
                        primaryAction={{
                          label: "Reset Filters",
                          icon: <RotateCcw className="w-3 h-3" strokeWidth={1.5} />,
                          onClick: resetAllCriteria,
                        }}
                      />
                    ) : (
                      <TridentEmptyState
                        variant="empty-list"
                        title={emptyTitle || "No records found."}
                        description={
                          emptyDescription || "Create a record or adjust active filters."
                        }
                        primaryAction={emptyPrimaryAction}
                        secondaryAction={emptySecondaryAction}
                      />
                    )}
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>
      </div>

      {/* Compact Pagination Footer */}
      <div className="flex items-center justify-between px-1 text-[11px] text-slate-500 dark:text-zinc-400 tabular-nums">
        <div className="font-mono">
          Showing {table.getRowModel().rows.length} of {table.getFilteredRowModel().rows.length} records
        </div>
        <div className="flex items-center gap-1.5">
          <Button
            variant="outline"
            size="sm"
            onClick={() => table.previousPage()}
            disabled={!table.getCanPreviousPage()}
            className="h-6 w-6 p-0"
            aria-label="Previous page"
          >
            <ChevronLeft className="h-3.5 w-3.5" strokeWidth={1.5} />
          </Button>
          <span className="font-mono text-slate-700 dark:text-zinc-300 px-1">
            {table.getState().pagination.pageIndex + 1} / {Math.max(1, table.getPageCount())}
          </span>
          <Button
            variant="outline"
            size="sm"
            onClick={() => table.nextPage()}
            disabled={!table.getCanNextPage()}
            className="h-6 w-6 p-0"
            aria-label="Next page"
          >
            <ChevronRight className="h-3.5 w-3.5" strokeWidth={1.5} />
          </Button>
        </div>
      </div>
    </div>
  );
}
