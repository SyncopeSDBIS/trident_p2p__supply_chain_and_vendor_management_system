import React, { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { calitateService } from "@/services/calitateService";
import { authService } from "@/services/authService";
import { canAccessModule, canPerformAction, MODULE_ROLES } from "@/lib/rbac";
import { InspectieListItemDTO } from "@/models/calitate.models";
import { DataTable } from "@/components/domain/DataTable";
import { StatusBadge } from "@/components/domain/StatusBadge";
import { Button } from "@/components/ui/button";
import { SlideOverDrawer } from "@/components/ui/slide-over-drawer";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Alert } from "@/components/ui/alert";
import { formatDate, formatDisplayId } from "@/lib/utils";
import { ColumnDef } from "@tanstack/react-table";
import { ShieldCheck, CheckCircle2, XCircle, ExternalLink } from "lucide-react";
import { ProblemDetail } from "@/models/problem-detail.models";

export function InspectieListView() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const currentRole = authService.getCurrentRole();
  const canManageInspection = canPerformAction(currentRole, "inspection:manage");
  const canViewNir = canAccessModule(currentRole, "finance_nir");
  const canViewNcr = canAccessModule(currentRole, "quality_ncr");
  const [verdictModalOpen, setVerdictModalOpen] = useState(false);
  const [selectedInspectie, setSelectedInspectie] = useState<InspectieListItemDTO | null>(null);
  const [inspectedRow, setInspectedRow] = useState<InspectieListItemDTO | null>(null);
  const [defecteGasite, setDefecteGasite] = useState<string>("0");
  const [errorProblem, setErrorProblem] = useState<ProblemDetail | null>(null);

  const {
    data: inspectii = [],
    isLoading,
    error: queryError,
  } = useQuery({
    queryKey: ["inspectii"],
    queryFn: () => calitateService.getInspectii(),
  });

  const { data: allNcrs = [] } = useQuery({
    queryKey: ["ncrs"],
    queryFn: () => calitateService.getNcrs(),
    enabled: !!inspectedRow && canViewNcr,
    staleTime: 60000,
  });

  const verdictMutation = useMutation({
    mutationFn: ({ id, defects }: { id: string; defects: number }) =>
      calitateService.trimiteVerdict(id, { defecteGasite: defects }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["inspectii"] });
      setVerdictModalOpen(false);
      setSelectedInspectie(null);
    },
    onError: (err: ProblemDetail) => {
      setErrorProblem(err);
    },
  });

  const openVerdictModal = (ins: InspectieListItemDTO) => {
    setSelectedInspectie(ins);
    setDefecteGasite("0");
    setErrorProblem(null);
    setVerdictModalOpen(true);
  };

  const columns: ColumnDef<InspectieListItemDTO>[] = [
    {
      accessorKey: "codMaterial",
      header: "SKU / Lot",
      cell: ({ row }) => (
        <div>
          <span className="font-mono text-[12px] font-semibold text-slate-900 dark:text-zinc-100 block">
            {row.original.codMaterial}
          </span>
          <span
            className="text-[11px] text-slate-500 dark:text-zinc-400 font-mono"
            title={row.original.lotId}
          >
            Lot {formatDisplayId(row.original.lotId)}
          </span>
        </div>
      ),
    },
    {
      accessorKey: "dataInceput",
      header: "Start Date",
      cell: ({ row }) => (
        <span className="tabular-nums text-slate-600 dark:text-zinc-400">
          {formatDate(row.original.dataInceput)}
        </span>
      ),
    },
    {
      accessorKey: "dimensiuneEsantion",
      header: "AQL Plan",
      cell: ({ row }) => (
        <span className="tabular-nums font-mono text-[12px] text-slate-800 dark:text-zinc-200">
          n={row.original.dimensiuneEsantion} (Ac={row.original.numarAcceptare}, Re=
          {row.original.numarRespingere})
        </span>
      ),
    },
    {
      accessorKey: "defecteGasite",
      header: () => <div className="text-right">Defects</div>,
      cell: ({ row }) => (
        <div className="text-right tabular-nums font-semibold text-slate-900 dark:text-zinc-100">
          {row.original.defecteGasite ?? 0}
        </div>
      ),
    },
    {
      accessorKey: "verdict",
      header: "Verdict",
      cell: ({ row }) => <StatusBadge status={row.original.verdict} />,
    },
    {
      accessorKey: "stareInspectie",
      header: "State",
      cell: ({ row }) => <StatusBadge status={row.original.stareInspectie} />,
    },
    {
      id: "actions",
      header: () => <div className="text-right">Actions</div>,
      cell: ({ row }) => (
        <div className="flex items-center justify-end" onClick={(e) => e.stopPropagation()}>
          {canManageInspection && row.original.stareInspectie !== "Finalizata" && (
            <Button
              size="sm"
              variant="default"
              onClick={() => openVerdictModal(row.original)}
              className="h-6 px-2 text-[11px] gap-1"
            >
              <ShieldCheck className="h-3 w-3" strokeWidth={1.5} />
              <span>Record Verdict</span>
            </Button>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-3">
      <div>
        <h1 className="text-base font-semibold tracking-tight text-slate-900 dark:text-zinc-100">
          AQL Quality Inspections Queue
        </h1>
        <p className="text-xs text-slate-500 dark:text-zinc-400">
          ISO 2859-1 / AQL sampling plans for incoming industrial lots
        </p>
      </div>

      {queryError && (
        <Alert variant="destructive" title="Server Communication Error">
          Unable to load quality inspections from backend.
        </Alert>
      )}

      <DataTable
        columns={columns}
        data={inspectii}
        loading={isLoading}
        onRowClick={(ins) => setInspectedRow(ins)}
        searchPlaceholder="Filter inspections by SKU, lot ID, verdict..."
        emptyTitle="No pending quality inspections."
        emptyDescription="Incoming lots are queued here automatically upon dock receipt."
        emptyPrimaryAction={
          canViewNir
            ? {
                label: "View Goods Receipts (NIR)",
                href: "/finance/nir",
                allowedRoles: [...MODULE_ROLES.finance_nir],
              }
            : undefined
        }
        emptySecondaryAction={
          canViewNcr
            ? {
                label: "View NCR-8D Reports",
                href: "/quality/ncr",
              }
            : undefined
        }
      />

      <SlideOverDrawer
        open={!!inspectedRow}
        onOpenChange={(open) => !open && setInspectedRow(null)}
        title={inspectedRow ? `AQL Inspection • ${inspectedRow.codMaterial}` : ""}
        description={inspectedRow ? `Lot ${formatDisplayId(inspectedRow.lotId)}` : ""}
      >
        {inspectedRow &&
          (() => {
            const linkedNcrs = allNcrs.filter(
              (n) => n.lotId === inspectedRow.lotId || n.inspectieId === inspectedRow.idInspectie
            );
            return (
              <div className="space-y-4 text-xs">
                <div className="flex items-center justify-between px-3 py-2 bg-[#F8FAFC] dark:bg-[#18181B] rounded-[4px] border border-slate-200 dark:border-zinc-800">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-zinc-400">
                    Inspection Status
                  </span>
                  <StatusBadge status={inspectedRow.stareInspectie} />
                </div>

                <div className="border border-slate-200 dark:border-zinc-800 rounded-[4px] divide-y divide-slate-200 dark:divide-zinc-800">
                  <div className="flex justify-between px-3 py-2">
                    <span className="text-slate-500 dark:text-zinc-400">Material SKU</span>
                    <span className="font-mono font-semibold text-slate-900 dark:text-zinc-100">
                      {inspectedRow.codMaterial}
                    </span>
                  </div>
                  <div className="flex justify-between px-3 py-2">
                    <span className="text-slate-500 dark:text-zinc-400">Lot ID</span>
                    <span
                      className="font-mono text-slate-700 dark:text-zinc-300"
                      title={inspectedRow.lotId}
                    >
                      {formatDisplayId(inspectedRow.lotId)}
                    </span>
                  </div>
                  <div className="flex justify-between px-3 py-2">
                    <span className="text-slate-500 dark:text-zinc-400">Start Date</span>
                    <span className="tabular-nums text-slate-700 dark:text-zinc-300">
                      {formatDate(inspectedRow.dataInceput)}
                    </span>
                  </div>
                  <div className="flex justify-between px-3 py-2">
                    <span className="text-slate-500 dark:text-zinc-400">AQL Sample Size (n)</span>
                    <span className="font-mono font-semibold tabular-nums">
                      {inspectedRow.dimensiuneEsantion}
                    </span>
                  </div>
                  <div className="flex justify-between px-3 py-2">
                    <span className="text-slate-500 dark:text-zinc-400">
                      Accept / Reject Threshold
                    </span>
                    <span className="font-mono tabular-nums">
                      Ac ≤ {inspectedRow.numarAcceptare} / Re ≥ {inspectedRow.numarRespingere}
                    </span>
                  </div>
                </div>

                {canViewNcr && linkedNcrs.length > 0 && (
                  <div className="border border-rose-200 dark:border-rose-900/60 rounded-[4px] overflow-hidden">
                    <div className="px-3 py-1.5 bg-rose-50 dark:bg-rose-950/30 border-b border-rose-200 dark:border-rose-900/60 text-[10.5px] font-semibold uppercase tracking-wider text-rose-700 dark:text-rose-300">
                      Linked Non-Conformance Reports ({linkedNcrs.length})
                    </div>
                    <div className="divide-y divide-rose-100 dark:divide-rose-900/40">
                      {linkedNcrs.map((ncr) => (
                        <button
                          key={ncr.idNcr}
                          type="button"
                          onClick={() => {
                            navigate("/quality/ncr");
                            setInspectedRow(null);
                          }}
                          className="w-full text-left px-3 py-2 flex items-center justify-between gap-2 hover:bg-rose-50/70 dark:hover:bg-rose-950/40 cursor-pointer"
                        >
                          <div className="min-w-0">
                            <div className="font-mono font-semibold">
                              {formatDisplayId(ncr.idNcr, { prefix: "NCR-" })}
                            </div>
                            <div className="text-[11px] text-slate-500 dark:text-zinc-400 truncate">
                              {ncr.cauzaRadacina || "Root cause under investigation"}
                            </div>
                          </div>
                          <ExternalLink
                            className="h-3.5 w-3.5 text-rose-500 shrink-0"
                            strokeWidth={1.5}
                          />
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {canManageInspection && inspectedRow.stareInspectie !== "Finalizata" && (
                  <Button
                    size="sm"
                    className="w-full gap-1.5"
                    onClick={() => {
                      const target = inspectedRow;
                      setInspectedRow(null);
                      openVerdictModal(target);
                    }}
                  >
                    <ShieldCheck className="h-3.5 w-3.5" strokeWidth={1.5} />
                    <span>Record AQL Verdict</span>
                  </Button>
                )}
              </div>
            );
          })()}
      </SlideOverDrawer>

      <Dialog open={verdictModalOpen} onOpenChange={setVerdictModalOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Record AQL Inspection Verdict</DialogTitle>
          </DialogHeader>

          {errorProblem && (
            <Alert variant="destructive" title="Verdict Submission Error">
              {errorProblem.detail || errorProblem.error}
            </Alert>
          )}

          {selectedInspectie && (
            <div className="space-y-3 py-1 text-xs">
              <div className="p-2.5 bg-[#F8FAFC] dark:bg-[#18181B] border border-slate-200 dark:border-zinc-800 rounded-[4px] space-y-1">
                <div className="flex justify-between">
                  <span className="text-slate-500 dark:text-zinc-400">Material SKU</span>
                  <span className="font-mono font-semibold">{selectedInspectie.codMaterial}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500 dark:text-zinc-400">Sample Size</span>
                  <span className="tabular-nums font-semibold">
                    {selectedInspectie.dimensiuneEsantion} pcs
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500 dark:text-zinc-400">Accept Threshold (Ac)</span>
                  <span className="tabular-nums font-semibold text-emerald-700 dark:text-emerald-400">
                    {selectedInspectie.numarAcceptare}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500 dark:text-zinc-400">Reject Threshold (Re)</span>
                  <span className="tabular-nums font-semibold text-rose-700 dark:text-rose-400">
                    {selectedInspectie.numarRespingere}
                  </span>
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-600 dark:text-zinc-400 mb-1">
                  Defects Found in Sample
                </label>
                <Input
                  type="number"
                  min="0"
                  value={defecteGasite}
                  onChange={(e) => setDefecteGasite(e.target.value)}
                  placeholder="0"
                />
              </div>

              <div className="text-[11px]">
                {(Number(defecteGasite) || 0) <= selectedInspectie.numarAcceptare ? (
                  <span className="text-emerald-700 dark:text-emerald-400 font-medium flex items-center gap-1.5">
                    <CheckCircle2 className="h-3.5 w-3.5" strokeWidth={1.5} />
                    Projected disposition: PASS (Lot conforms to AQL)
                  </span>
                ) : (
                  <span className="text-rose-700 dark:text-rose-400 font-medium flex items-center gap-1.5">
                    <XCircle className="h-3.5 w-3.5" strokeWidth={1.5} />
                    Projected disposition: FAIL (Auto-opens NCR-8D ticket)
                  </span>
                )}
              </div>
            </div>
          )}

          <DialogFooter>
            <Button variant="outline" size="sm" onClick={() => setVerdictModalOpen(false)}>
              Cancel
            </Button>
            <Button
              size="sm"
              disabled={
                verdictMutation.isPending || !selectedInspectie || defecteGasite.trim() === ""
              }
              onClick={() => {
                const num = parseInt(defecteGasite, 10);
                if (!isNaN(num) && num >= 0 && selectedInspectie) {
                  verdictMutation.mutate({
                    id: selectedInspectie.idInspectie,
                    defects: num,
                  });
                }
              }}
            >
              Confirm Verdict
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
