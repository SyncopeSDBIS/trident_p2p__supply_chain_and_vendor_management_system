import React, { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { calitateService } from "@/services/calitateService";
import { authService } from "@/services/authService";
import { canPerformAction, MODULE_ROLES } from "@/lib/rbac";
import { NCRListItemDTO } from "@/models/calitate.models";
import { DataTable } from "@/components/domain/DataTable";
import { StatusBadge } from "@/components/domain/StatusBadge";
import { SlideOverDrawer } from "@/components/ui/slide-over-drawer";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Alert } from "@/components/ui/alert";
import { useUiStore } from "@/store/useUiStore";
import { formatDate, formatDisplayId } from "@/lib/utils";
import { ColumnDef } from "@tanstack/react-table";
import {
  AlertTriangle,
  Ban,
  CheckCircle2,
  ExternalLink,
  RotateCcw,
  ShieldCheck,
} from "lucide-react";

export function NcrListView() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const pushToast = useUiStore((s) => s.pushToast);
  const currentRole = authService.getCurrentRole();
  const canManageNcr = canPerformAction(currentRole, "ncr:manage");
  const [selectedNcr, setSelectedNcr] = useState<NCRListItemDTO | null>(null);
  const [cauzaInput, setCauzaInput] = useState("");
  const [capaDesc, setCapaDesc] = useState("");
  const [capaOwner, setCapaOwner] = useState("");
  const [capaDue, setCapaDue] = useState(
    new Date(Date.now() + 14 * 86400000).toISOString().split("T")[0]
  );

  const {
    data: ncrs = [],
    isLoading,
    error,
  } = useQuery({
    queryKey: ["ncrs"],
    queryFn: () => calitateService.getNcrs(),
  });

  const { data: inspectii = [] } = useQuery({
    queryKey: ["inspectii"],
    queryFn: () => calitateService.getInspectii(),
    enabled: !!selectedNcr,
    staleTime: 60000,
  });

  const closeMutation = useMutation({
    mutationFn: (id: string) => calitateService.inchideNcr(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["ncrs"] });
      pushToast({
        variant: "success",
        title: "NCR Closed",
        description: "Non-conformance dossier closed.",
      });
    },
  });

  const rootCauseMutation = useMutation({
    mutationFn: ({ id, cauza }: { id: string; cauza: string }) =>
      calitateService.analizeazaCauzaNcr(id, cauza),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["ncrs"] });
      if (selectedNcr) setSelectedNcr({ ...selectedNcr, cauzaRadacina: cauzaInput });
      setCauzaInput("");
      pushToast({
        variant: "success",
        title: "Root Cause Recorded",
        description: "8D D4 analysis saved.",
      });
    },
    onError: (err: any) => {
      pushToast({
        variant: "error",
        title: "Update Rejected",
        description: err?.detail || err?.error || "Unable to record root cause.",
      });
    },
  });

  const capaMutation = useMutation({
    mutationFn: ({
      id,
      descriere,
      responsabil,
      termen,
    }: {
      id: string;
      descriere: string;
      responsabil: string;
      termen: string;
    }) => calitateService.initiazaActiuneNcr(id, { descriere, responsabil, termen }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["ncrs"] });
      if (selectedNcr) {
        setSelectedNcr({ ...selectedNcr, descriereActiune: capaDesc, termen: capaDue });
      }
      setCapaDesc("");
      setCapaOwner("");
      pushToast({
        variant: "success",
        title: "CAPA Action Assigned",
        description: "8D D5 corrective action saved.",
      });
    },
    onError: (err: any) => {
      pushToast({
        variant: "error",
        title: "CAPA Rejected",
        description: err?.detail || err?.error || "Record root cause first before assigning CAPA.",
      });
    },
  });

  const escalateMutation = useMutation({
    mutationFn: (id: string) => calitateService.escaladeazaNcr(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["ncrs"] });
      setSelectedNcr(null);
      pushToast({
        variant: "info",
        title: "NCR Escalated",
        description: "Escalated to Quality Management.",
      });
    },
  });

  const verifyMutation = useMutation({
    mutationFn: (id: string) => calitateService.verificaNcr(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["ncrs"] });
      setSelectedNcr(null);
      pushToast({
        variant: "success",
        title: "CAPA Verified (8D D7)",
        description: "NCR is ready for final closure.",
      });
    },
  });

  const reopenMutation = useMutation({
    mutationFn: ({ id, motiv }: { id: string; motiv?: string }) =>
      calitateService.redeschideNcr(id, motiv),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["ncrs"] });
      setSelectedNcr(null);
      pushToast({
        variant: "info",
        title: "NCR Reopened",
        description: "Returned to Root Cause Analysis (8D D4).",
      });
    },
  });

  const cancelNcrMutation = useMutation({
    mutationFn: ({ id, motiv }: { id: string; motiv?: string }) =>
      calitateService.anuleazaNcr(id, motiv),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["ncrs"] });
      setSelectedNcr(null);
      pushToast({
        variant: "info",
        title: "NCR Cancelled",
        description: "Marked as cancelled in ISO 9001 audit log.",
      });
    },
  });

  const columns: ColumnDef<NCRListItemDTO>[] = [
    {
      accessorKey: "idNcr",
      header: "NCR #",
      cell: ({ row }) => (
        <span
          className="font-mono text-[12px] font-semibold text-slate-900 dark:text-zinc-100"
          title={row.original.idNcr}
        >
          {formatDisplayId(row.original.idNcr, { prefix: "NCR-" })}
        </span>
      ),
    },
    {
      accessorKey: "lotId",
      header: "Lot ID",
      cell: ({ row }) => (
        <span
          className="font-mono text-[12px] text-slate-600 dark:text-zinc-400"
          title={row.original.lotId}
        >
          {formatDisplayId(row.original.lotId)}
        </span>
      ),
    },
    {
      accessorKey: "cauzaRadacina",
      header: "Root Cause (8D D4)",
      cell: ({ row }) =>
        row.original.cauzaRadacina || (
          <span className="text-slate-400 dark:text-zinc-500">Under investigation</span>
        ),
    },
    {
      accessorKey: "descriereActiune",
      header: "CAPA Action",
      cell: ({ row }) =>
        row.original.descriereActiune || (
          <span className="text-slate-400 dark:text-zinc-500">Action pending</span>
        ),
    },
    {
      accessorKey: "termen",
      header: "Due Date",
      cell: ({ row }) => (
        <span className="tabular-nums text-slate-600 dark:text-zinc-400">
          {formatDate(row.original.termen)}
        </span>
      ),
    },
    {
      accessorKey: "stareNcr",
      header: "Status",
      cell: ({ row }) => <StatusBadge status={row.original.stareNcr} />,
    },
    {
      id: "actions",
      header: () => <div className="text-right">Actions</div>,
      cell: ({ row }) => (
        <div className="flex items-center justify-end">
          {canManageNcr && row.original.stareNcr !== "Inchis" && (
            <Button
              size="sm"
              variant="outline"
              disabled={closeMutation.isPending}
              onClick={(e) => {
                e.stopPropagation();
                if (
                  window.confirm(
                    `Confirm closure of ${formatDisplayId(row.original.idNcr, { prefix: "NCR-" })} after CAPA verification?`
                  )
                ) {
                  closeMutation.mutate(row.original.idNcr);
                }
              }}
              className="h-6 px-2 text-[11px] gap-1"
            >
              <CheckCircle2
                className="h-3 w-3 text-emerald-600 dark:text-emerald-400"
                strokeWidth={1.5}
              />
              <span>Close NCR</span>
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
          Non-Conformance Reports (NCR-8D)
        </h1>
        <p className="text-xs text-slate-500 dark:text-zinc-400">
          Quality exception tickets opened on rejected AQL lots and CAPA resolution log
        </p>
      </div>

      {error && (
        <Alert variant="destructive" title="Server Communication Error">
          Unable to load NCR-8D reports from backend.
        </Alert>
      )}

      <DataTable
        columns={columns}
        data={ncrs}
        loading={isLoading}
        onRowClick={(ncr) => setSelectedNcr(ncr)}
        searchPlaceholder="Filter NCRs by ticket ID, root cause, status..."
        emptyTitle="No non-conformance reports (NCR-8D) found."
        emptyDescription="All inspected lots conformed to AQL acceptance thresholds."
        emptyPrimaryAction={{
          label: "Open AQL Queue",
          href: "/quality/inspections",
          allowedRoles: [...MODULE_ROLES.quality_inspections],
        }}
      />

      <SlideOverDrawer
        open={!!selectedNcr}
        onOpenChange={(open) => !open && setSelectedNcr(null)}
        title={
          selectedNcr
            ? `NCR Inspector • ${formatDisplayId(selectedNcr.idNcr, { prefix: "NCR-" })}`
            : ""
        }
        description={selectedNcr ? `ID: ${formatDisplayId(selectedNcr.idNcr)}` : ""}
      >
        {selectedNcr &&
          (() => {
            const linkedInspection = inspectii.find(
              (i) => i.idInspectie === selectedNcr.inspectieId || i.lotId === selectedNcr.lotId
            );
            return (
              <div className="space-y-4 text-xs">
                <div className="flex items-center justify-between px-3 py-2 bg-[#F8FAFC] dark:bg-[#18181B] rounded-[4px] border border-slate-200 dark:border-zinc-800">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-zinc-400">
                    NCR Status
                  </span>
                  <StatusBadge status={selectedNcr.stareNcr} />
                </div>

                <div className="border border-slate-200 dark:border-zinc-800 rounded-[4px] divide-y divide-slate-200 dark:divide-zinc-800">
                  {linkedInspection && (
                    <>
                      <div className="flex justify-between px-3 py-2">
                        <span className="text-slate-500 dark:text-zinc-400">Material SKU</span>
                        <span className="font-mono font-semibold text-slate-900 dark:text-zinc-100">
                          {linkedInspection.codMaterial}
                        </span>
                      </div>
                      <div className="flex justify-between px-3 py-2">
                        <span className="text-slate-500 dark:text-zinc-400">AQL Plan</span>
                        <span className="font-mono tabular-nums">
                          n={linkedInspection.dimensiuneEsantion} (Ac=
                          {linkedInspection.numarAcceptare}, Re={linkedInspection.numarRespingere})
                        </span>
                      </div>
                    </>
                  )}
                  <div className="flex justify-between px-3 py-2">
                    <span className="text-slate-500 dark:text-zinc-400">Lot ID</span>
                    <span className="font-mono text-[11px]" title={selectedNcr.lotId}>
                      {formatDisplayId(selectedNcr.lotId)}
                    </span>
                  </div>
                  <div className="flex justify-between px-3 py-2">
                    <span className="text-slate-500 dark:text-zinc-400">Inspection ID</span>
                    <span className="font-mono text-[11px]" title={selectedNcr.inspectieId}>
                      {formatDisplayId(selectedNcr.inspectieId)}
                    </span>
                  </div>
                  <div className="flex justify-between px-3 py-2">
                    <span className="text-slate-500 dark:text-zinc-400">Target Due Date</span>
                    <span className="tabular-nums font-medium">
                      {formatDate(selectedNcr.termen)}
                    </span>
                  </div>
                  <div className="px-3 py-2 space-y-1">
                    <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 dark:text-zinc-500 block">
                      Root Cause (8D D4)
                    </span>
                    <p className="text-slate-800 dark:text-zinc-200">
                      {selectedNcr.cauzaRadacina || "Pending investigation"}
                    </p>
                  </div>
                  <div className="px-3 py-2 space-y-1">
                    <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 dark:text-zinc-500 block">
                      Corrective Action (CAPA)
                    </span>
                    <p className="text-slate-800 dark:text-zinc-200">
                      {selectedNcr.descriereActiune || "Pending action plan"}
                    </p>
                  </div>
                </div>

                {canManageNcr &&
                  selectedNcr.stareNcr !== "Inchis" &&
                  selectedNcr.stareNcr !== "Anulat" && (
                    <div className="space-y-3 pt-1">
                      {/* Update 8D D4 Root Cause */}
                      <div className="p-2.5 rounded-[4px] border border-slate-200 dark:border-zinc-800 bg-[#F8FAFC] dark:bg-[#18181B] space-y-2">
                        <div className="text-[10.5px] font-semibold uppercase tracking-wider text-slate-600 dark:text-zinc-300">
                          Update Root Cause (8D D4)
                        </div>
                        <div className="flex gap-1.5">
                          <Input
                            value={cauzaInput}
                            onChange={(e) => setCauzaInput(e.target.value)}
                            placeholder="Enter verified root cause..."
                            className="h-7 text-xs bg-white dark:bg-[#111113]"
                          />
                          <Button
                            size="sm"
                            className="h-7 shrink-0"
                            disabled={rootCauseMutation.isPending || !cauzaInput.trim()}
                            onClick={() =>
                              rootCauseMutation.mutate({
                                id: selectedNcr.idNcr,
                                cauza: cauzaInput.trim(),
                              })
                            }
                          >
                            Save
                          </Button>
                        </div>
                      </div>

                      {/* Assign 8D D5 CAPA Corrective Action */}
                      <div className="p-2.5 rounded-[4px] border border-slate-200 dark:border-zinc-800 bg-[#F8FAFC] dark:bg-[#18181B] space-y-2">
                        <div className="text-[10.5px] font-semibold uppercase tracking-wider text-slate-600 dark:text-zinc-300">
                          Assign Corrective Action (CAPA)
                        </div>
                        <Input
                          value={capaDesc}
                          onChange={(e) => setCapaDesc(e.target.value)}
                          placeholder="Corrective action plan..."
                          className="h-7 text-xs bg-white dark:bg-[#111113]"
                        />
                        <div className="grid grid-cols-2 gap-1.5">
                          <Input
                            value={capaOwner}
                            onChange={(e) => setCapaOwner(e.target.value)}
                            placeholder="Owner / Responsabil"
                            className="h-7 text-xs bg-white dark:bg-[#111113]"
                          />
                          <Input
                            type="date"
                            value={capaDue}
                            onChange={(e) => setCapaDue(e.target.value)}
                            className="h-7 text-xs bg-white dark:bg-[#111113]"
                          />
                        </div>
                        <Button
                          size="sm"
                          variant="outline"
                          className="w-full h-7"
                          disabled={capaMutation.isPending || !capaDesc.trim() || !capaOwner.trim()}
                          onClick={() =>
                            capaMutation.mutate({
                              id: selectedNcr.idNcr,
                              descriere: capaDesc.trim(),
                              responsabil: capaOwner.trim(),
                              termen: capaDue,
                            })
                          }
                        >
                          {capaMutation.isPending ? "Saving CAPA..." : "Save CAPA Action"}
                        </Button>
                      </div>
                    </div>
                  )}

                <div className="space-y-2">
                  {canManageNcr &&
                    selectedNcr.stareNcr !== "Inchis" &&
                    selectedNcr.stareNcr !== "Anulat" && (
                      <>
                        {selectedNcr.stareNcr === "ActiuneCorectivaInCurs" && (
                          <Button
                            size="sm"
                            className="w-full gap-1.5"
                            disabled={verifyMutation.isPending}
                            onClick={() => verifyMutation.mutate(selectedNcr.idNcr)}
                          >
                            <ShieldCheck className="h-3.5 w-3.5" strokeWidth={1.5} />
                            <span>Verify CAPA Effectiveness (8D D7)</span>
                          </Button>
                        )}

                        {(selectedNcr.stareNcr === "Escaladat" ||
                          selectedNcr.stareNcr === "ActiuneCorectivaInCurs" ||
                          selectedNcr.stareNcr === "Verificat") && (
                          <Button
                            size="sm"
                            variant="outline"
                            className="w-full gap-1.5"
                            disabled={reopenMutation.isPending}
                            onClick={() => {
                              const motiv = window.prompt(
                                "Re-open 8D Root Cause Analysis? Enter reason:",
                                "Additional root cause investigation required"
                              );
                              if (motiv !== null) {
                                reopenMutation.mutate({
                                  id: selectedNcr.idNcr,
                                  motiv: motiv.trim() || undefined,
                                });
                              }
                            }}
                          >
                            <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.5} />
                            <span>Re-open Root Cause Analysis</span>
                          </Button>
                        )}

                        <div className="grid grid-cols-2 gap-2">
                          {selectedNcr.stareNcr !== "Escaladat" &&
                            selectedNcr.stareNcr !== "Verificat" && (
                              <Button
                                size="sm"
                                variant="outline"
                                className="gap-1 text-amber-700 dark:text-amber-400"
                                disabled={escalateMutation.isPending}
                                onClick={() => escalateMutation.mutate(selectedNcr.idNcr)}
                              >
                                <AlertTriangle className="h-3.5 w-3.5" strokeWidth={1.5} />
                                <span>Escalate</span>
                              </Button>
                            )}
                          {selectedNcr.stareNcr === "Verificat" && (
                            <Button
                              size="sm"
                              className="gap-1"
                              disabled={closeMutation.isPending}
                              onClick={() => {
                                closeMutation.mutate(selectedNcr.idNcr);
                                setSelectedNcr(null);
                              }}
                            >
                              <CheckCircle2 className="h-3.5 w-3.5" strokeWidth={1.5} />
                              <span>Close NCR (8D D8)</span>
                            </Button>
                          )}
                          <Button
                            size="sm"
                            variant="outline"
                            className="gap-1 text-rose-700 dark:text-rose-400"
                            disabled={cancelNcrMutation.isPending}
                            onClick={() => {
                              const motiv = window.prompt(
                                "Cancel this NCR (duplicate / false positive)? Enter reason:",
                                "Duplicate / opened in error"
                              );
                              if (motiv !== null) {
                                cancelNcrMutation.mutate({
                                  id: selectedNcr.idNcr,
                                  motiv: motiv.trim() || undefined,
                                });
                              }
                            }}
                          >
                            <Ban className="h-3.5 w-3.5" strokeWidth={1.5} />
                            <span>Cancel NCR</span>
                          </Button>
                        </div>
                      </>
                    )}
                  <Button
                    size="sm"
                    variant="outline"
                    className="w-full gap-1.5"
                    onClick={() => {
                      navigate("/system/documents");
                      setSelectedNcr(null);
                    }}
                  >
                    <ExternalLink className="h-3.5 w-3.5" strokeWidth={1.5} />
                    <span>Open DMS Evidence Archive</span>
                  </Button>
                </div>
              </div>
            );
          })()}
      </SlideOverDrawer>
    </div>
  );
}
