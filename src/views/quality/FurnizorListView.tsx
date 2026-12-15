import React, { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { furnizorService } from "@/services/furnizorService";
import { comandaService } from "@/services/comandaService";
import { authService } from "@/services/authService";
import { canAccessModule, canPerformAction, MODULE_ROLES } from "@/lib/rbac";
import { FurnizorSummaryDTO } from "@/models/furnizor.models";
import { DataTable } from "@/components/domain/DataTable";
import { StatusBadge } from "@/components/domain/StatusBadge";
import { Button } from "@/components/ui/button";
import { SlideOverDrawer } from "@/components/ui/slide-over-drawer";
import { Input } from "@/components/ui/input";
import { Alert } from "@/components/ui/alert";
import { useUiStore } from "@/store/useUiStore";
import { formatCurrency, formatDate, formatDisplayId } from "@/lib/utils";
import { ColumnDef } from "@tanstack/react-table";
import { Plus, Check, ExternalLink, Pencil, Ban, Trash2 } from "lucide-react";
import { useCurrency } from "@/context/CurrencyContext";

export function FurnizorListView() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const pushToast = useUiStore((s) => s.pushToast);
  const { supportedCurrencies } = useCurrency();
  const currentRole = authService.getCurrentRole();
  const canManageSuppliers = canPerformAction(currentRole, "supplier:manage");
  const canReadOrders = canAccessModule(currentRole, "procurement_orders");
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [selectedVendor, setSelectedVendor] = useState<FurnizorSummaryDTO | null>(null);
  const [editingVendor, setEditingVendor] = useState(false);
  const [editName, setEditName] = useState("");
  const [editIban, setEditIban] = useState("");
  const [editMoneda, setEditMoneda] = useState("RON");
  const [denumire, setDenumire] = useState("");
  const [codFiscal, setCodFiscal] = useState("");
  const [iban, setIban] = useState("");
  const [moneda, setMoneda] = useState("RON");
  const [registerError, setRegisterError] = useState<string | null>(null);

  const {
    data: furnizori = [],
    isLoading,
    error,
  } = useQuery({
    queryKey: ["furnizori"],
    queryFn: () => furnizorService.getFurnizori(),
  });

  const { data: allOrders = [] } = useQuery({
    queryKey: ["comenzi"],
    queryFn: () => comandaService.getComenzi(),
    enabled: !!selectedVendor && canReadOrders,
    staleTime: 60000,
  });

  const updateVendorMutation = useMutation({
    mutationFn: ({
      id,
      denumire: nextName,
      iban: nextIban,
      moneda: nextMoneda,
    }: {
      id: string;
      denumire: string;
      iban: string;
      moneda: string;
    }) =>
      furnizorService.actualizeaza(id, { denumire: nextName, iban: nextIban, moneda: nextMoneda }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["furnizori"] });
      setEditingVendor(false);
      if (selectedVendor) {
        setSelectedVendor({
          ...selectedVendor,
          denumire: editName,
          iban: editIban,
          moneda: editMoneda,
        });
      }
      pushToast({
        variant: "success",
        title: "Vendor Profile Updated",
        description: "Changes persisted to AVL.",
      });
    },
    onError: (err: any) => {
      pushToast({
        variant: "error",
        title: "Update Failed",
        description: err?.detail || err?.error || "Unable to update vendor.",
      });
    },
  });

  const blockVendorMutation = useMutation({
    mutationFn: ({ id, motiv }: { id: string; motiv: string }) =>
      furnizorService.blocheaza(id, motiv),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["furnizori"] });
      setSelectedVendor(null);
      pushToast({
        variant: "info",
        title: "Vendor Blocked",
        description: "Payments and new POs are now restricted.",
      });
    },
    onError: (err: any) => {
      pushToast({
        variant: "error",
        title: "Block Failed",
        description: err?.detail || err?.error || "Unable to block vendor.",
      });
    },
  });

  const deleteVendorMutation = useMutation({
    mutationFn: (id: string) => furnizorService.sterge(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["furnizori"] });
      setSelectedVendor(null);
      pushToast({
        variant: "success",
        title: "Vendor Deleted",
        description: "Supplier record has been removed from AVL.",
      });
    },
    onError: (err: any) => {
      pushToast({
        variant: "error",
        title: "Delete Failed",
        description:
          err?.detail || err?.error || "Unable to delete vendor (may have linked orders/invoices).",
      });
    },
  });

  const registerMutation = useMutation({
    mutationFn: () =>
      furnizorService.inregistreaza({
        denumire: denumire.trim(),
        codFiscal: codFiscal.trim(),
        iban: iban.trim() || undefined,
        moneda,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["furnizori"] });
      setRegisterError(null);
      setDrawerOpen(false);
      setDenumire("");
      setCodFiscal("");
      setIban("");
      pushToast({
        variant: "success",
        title: "Candidate Vendor Registered",
        description: "Supplier added to AVL in Pending Evaluation status.",
      });
    },
    onError: (err: any) => {
      const msg =
        err?.detail || err?.error || "Unable to register vendor. Check Tax ID and IBAN format.";
      setRegisterError(msg);
      pushToast({
        variant: "error",
        title: "Vendor Registration Failed",
        description: msg,
      });
    },
  });

  const approveMutation = useMutation({
    mutationFn: (id: string) => furnizorService.aproba(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["furnizori"] });
      pushToast({
        variant: "success",
        title: "Vendor Approved (AVL)",
        description: "Supplier is now qualified for Purchase Orders.",
      });
    },
    onError: (err: any) => {
      pushToast({
        variant: "error",
        title: "Approval Failed",
        description: err?.detail || err?.error || "Unable to approve vendor.",
      });
    },
  });

  const reactivateVendorMutation = useMutation({
    mutationFn: ({ id, motiv }: { id: string; motiv?: string }) =>
      furnizorService.reactiveaza(id, motiv),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["furnizori"] });
      setSelectedVendor(null);
      pushToast({
        variant: "success",
        title: "Vendor Sent to Re-Evaluation",
        description: "Status moved to In Evaluation for AVL re-qualification.",
      });
    },
    onError: (err: any) => {
      pushToast({
        variant: "error",
        title: "Re-evaluation Failed",
        description: err?.detail || err?.error || "Unable to re-open AVL qualification.",
      });
    },
  });

  const columns: ColumnDef<FurnizorSummaryDTO>[] = [
    {
      accessorKey: "denumire",
      header: "Legal Entity Name",
      cell: ({ row }) => (
        <div className="min-w-[180px]">
          <span className="font-semibold text-slate-900 dark:text-zinc-100 block truncate">
            {row.original.denumire}
          </span>
          <span className="text-[11px] text-slate-500 dark:text-zinc-400 font-mono">
            {row.original.codFiscal || row.original.cui || "—"}
          </span>
        </div>
      ),
    },
    {
      accessorKey: "iban",
      header: "Settlement IBAN",
      cell: ({ row }) => (
        <span className="font-mono text-[12px] text-slate-700 dark:text-zinc-300">
          {row.original.iban}
        </span>
      ),
    },
    {
      accessorKey: "moneda",
      header: "CCY",
      cell: ({ row }) => (
        <span className="font-mono text-[12px] font-medium">{row.original.moneda}</span>
      ),
    },
    {
      accessorKey: "ultimulScor",
      header: () => <div className="text-right">Quality Score</div>,
      cell: ({ row }) => (
        <div className="text-right tabular-nums font-semibold text-slate-900 dark:text-zinc-100">
          {row.original.ultimulScor ?? row.original.scorCalitate ?? 100} / 100
        </div>
      ),
    },
    {
      accessorKey: "stare",
      header: "AVL Status",
      cell: ({ row }) => <StatusBadge status={row.original.stare} />,
    },
    {
      id: "actions",
      header: () => <div className="text-right">Actions</div>,
      cell: ({ row }) => (
        <div className="flex items-center justify-end">
          {canManageSuppliers && row.original.stare === "InEvaluare" && (
            <Button
              size="sm"
              variant="default"
              disabled={approveMutation.isPending}
              onClick={(e) => {
                e.stopPropagation();
                approveMutation.mutate(row.original.id);
              }}
              className="h-6 px-2 text-[11px] gap-1"
            >
              <Check className="h-3 w-3" strokeWidth={1.5} />
              <span>Approve AVL</span>
            </Button>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-3">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <h1 className="text-base font-semibold tracking-tight text-slate-900 dark:text-zinc-100">
            Approved Vendor List (AVL)
          </h1>
          <p className="text-xs text-slate-500 dark:text-zinc-400">
            Supplier master register, ISO qualification audit, and monthly quality scorecard
          </p>
        </div>
        {canManageSuppliers && (
          <Button size="sm" onClick={() => setDrawerOpen(true)} className="gap-1.5">
            <Plus className="h-3.5 w-3.5" strokeWidth={1.5} />
            <span>Register Vendor</span>
          </Button>
        )}
      </div>

      {error && (
        <Alert variant="destructive" title="Server Communication Error">
          Unable to load supplier catalog from backend.
        </Alert>
      )}

      <DataTable
        columns={columns}
        data={furnizori}
        loading={isLoading}
        onRowClick={(vendor) => setSelectedVendor(vendor)}
        searchPlaceholder="Filter vendors by name, tax ID, status..."
        emptyTitle="No vendors found in AVL catalog."
        emptyDescription="Register a candidate vendor to initiate qualification."
        emptyPrimaryAction={
          canManageSuppliers
            ? {
                label: "Register Vendor",
                onClick: () => setDrawerOpen(true),
                allowedRoles: [...MODULE_ROLES.quality_ncr],
              }
            : undefined
        }
      />

      {/* Vendor Inspector Drawer */}
      <SlideOverDrawer
        open={!!selectedVendor}
        onOpenChange={(open) => {
          if (!open) {
            setSelectedVendor(null);
            setEditingVendor(false);
          }
        }}
        title={selectedVendor ? `Vendor Profile • ${selectedVendor.denumire}` : ""}
        description={selectedVendor ? `ID: ${formatDisplayId(selectedVendor.id)}` : ""}
      >
        {selectedVendor &&
          (() => {
            const vendorOrders = allOrders.filter((o) => o.furnizorId === selectedVendor.id);
            return (
              <div className="space-y-4 text-xs">
                <div className="flex items-center justify-between px-3 py-2 bg-[#F8FAFC] dark:bg-[#18181B] rounded-[4px] border border-slate-200 dark:border-zinc-800">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-zinc-400">
                    Qualification Status
                  </span>
                  <div className="flex items-center gap-2">
                    <StatusBadge status={selectedVendor.stare} />
                    {canManageSuppliers && !editingVendor && (
                      <Button
                        size="sm"
                        variant="outline"
                        className="h-6 px-2 text-[11px] gap-1"
                        onClick={() => {
                          setEditName(selectedVendor.denumire || "");
                          setEditIban(selectedVendor.iban || "");
                          setEditMoneda(selectedVendor.moneda || "RON");
                          setEditingVendor(true);
                        }}
                      >
                        <Pencil className="h-3 w-3" strokeWidth={1.5} />
                        <span>Edit</span>
                      </Button>
                    )}
                  </div>
                </div>

                {editingVendor && (
                  <div className="p-3 rounded-[4px] border border-[#002B5B]/25 dark:border-[#38BDF8]/30 bg-[#EFF6FF]/50 dark:bg-[#0A4D96]/15 space-y-2.5">
                    <div className="text-[10.5px] font-semibold uppercase tracking-wider text-[#002B5B] dark:text-[#38BDF8]">
                      Edit Vendor Master Data
                    </div>
                    <div className="space-y-1">
                      <label className="block text-[11px] font-medium text-slate-600 dark:text-zinc-300">
                        Legal Entity Name
                      </label>
                      <Input
                        value={editName}
                        onChange={(e) => setEditName(e.target.value)}
                        className="h-7 text-xs bg-white dark:bg-[#111113]"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="block text-[11px] font-medium text-slate-600 dark:text-zinc-300">
                        IBAN
                      </label>
                      <Input
                        value={editIban}
                        onChange={(e) => setEditIban(e.target.value)}
                        className="h-7 text-xs font-mono uppercase bg-white dark:bg-[#111113]"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="block text-[11px] font-medium text-slate-600 dark:text-zinc-300">
                        Contract Currency
                      </label>
                      <select
                        value={editMoneda}
                        onChange={(e) => setEditMoneda(e.target.value)}
                        className="flex h-7 w-full rounded-[4px] border border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#111113] text-slate-900 dark:text-zinc-100 px-2 text-xs font-mono"
                      >
                        {supportedCurrencies.slice(0, 8).map((code) => (
                          <option key={code} value={code}>
                            {code}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="flex items-center justify-end gap-1.5 pt-1">
                      <Button
                        size="sm"
                        variant="ghost"
                        className="h-7"
                        onClick={() => setEditingVendor(false)}
                      >
                        Cancel
                      </Button>
                      <Button
                        size="sm"
                        className="h-7"
                        disabled={updateVendorMutation.isPending || !editName.trim()}
                        onClick={() =>
                          updateVendorMutation.mutate({
                            id: selectedVendor.id,
                            denumire: editName.trim(),
                            iban: editIban.trim().toUpperCase(),
                            moneda: editMoneda,
                          })
                        }
                      >
                        {updateVendorMutation.isPending ? "Saving..." : "Save Profile"}
                      </Button>
                    </div>
                  </div>
                )}

                <div className="border border-slate-200 dark:border-zinc-800 rounded-[4px] divide-y divide-slate-200 dark:divide-zinc-800">
                  <div className="flex justify-between px-3 py-2">
                    <span className="text-slate-500 dark:text-zinc-400">Tax ID (CUI)</span>
                    <span className="font-mono font-medium">
                      {selectedVendor.codFiscal || selectedVendor.cui || "—"}
                    </span>
                  </div>
                  <div className="flex justify-between px-3 py-2">
                    <span className="text-slate-500 dark:text-zinc-400">IBAN</span>
                    <span className="font-mono">{selectedVendor.iban || "—"}</span>
                  </div>
                  <div className="flex justify-between px-3 py-2">
                    <span className="text-slate-500 dark:text-zinc-400">Contract Currency</span>
                    <span className="font-mono font-semibold">{selectedVendor.moneda}</span>
                  </div>
                  <div className="flex justify-between px-3 py-2">
                    <span className="text-slate-500 dark:text-zinc-400">Quality Score</span>
                    <span className="font-semibold tabular-nums">
                      {selectedVendor.ultimulScor ?? selectedVendor.scorCalitate ?? 100} / 100
                    </span>
                  </div>
                </div>

                {canReadOrders && (
                  <div className="border border-slate-200 dark:border-zinc-800 rounded-[4px] overflow-hidden">
                    <div className="px-3 py-1.5 bg-[#F8FAFC] dark:bg-[#18181B] border-b border-slate-200 dark:border-zinc-800 text-[10.5px] font-semibold uppercase tracking-wider text-slate-500 dark:text-zinc-400">
                      Purchase Orders History ({vendorOrders.length})
                    </div>
                    {vendorOrders.length === 0 ? (
                      <div className="px-3 py-2.5 text-slate-400 dark:text-zinc-500">
                        No purchase orders issued to this vendor yet.
                      </div>
                    ) : (
                      <div className="divide-y divide-slate-200 dark:divide-zinc-800 max-h-52 overflow-y-auto">
                        {vendorOrders.slice(0, 6).map((po) => (
                          <button
                            key={po.id}
                            type="button"
                            onClick={() => {
                              navigate(`/procurement/orders/${po.id}`);
                              setSelectedVendor(null);
                            }}
                            className="w-full text-left px-3 py-2 flex items-center justify-between gap-2 hover:bg-[#F1F5F9] dark:hover:bg-[#18181B] transition-colors cursor-pointer"
                          >
                            <div className="min-w-0">
                              <div className="font-mono font-semibold text-slate-900 dark:text-zinc-100">
                                {po.numarComanda}
                              </div>
                              <div className="text-[11px] text-slate-500 dark:text-zinc-400 tabular-nums">
                                {formatDate(po.dataComanda)} · {po.depozit}
                              </div>
                            </div>
                            <div className="flex items-center gap-2 shrink-0">
                              <span className="font-mono font-semibold tabular-nums">
                                {formatCurrency(po.valoareTotalaEstimata, po.moneda || "RON")}
                              </span>
                              <ExternalLink className="h-3 w-3 text-slate-400" strokeWidth={1.5} />
                            </div>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {canManageSuppliers && selectedVendor.stare === "InEvaluare" && (
                  <Button
                    size="sm"
                    className="w-full gap-1.5"
                    disabled={approveMutation.isPending}
                    onClick={() => {
                      approveMutation.mutate(selectedVendor.id);
                      setSelectedVendor(null);
                    }}
                  >
                    <Check className="h-3.5 w-3.5" strokeWidth={1.5} />
                    <span>Approve Vendor (AVL)</span>
                  </Button>
                )}

                {canManageSuppliers &&
                  (selectedVendor.stare === "Suspendat" || selectedVendor.stare === "Blocat") && (
                    <Button
                      size="sm"
                      variant="outline"
                      className="w-full gap-1.5 text-[#002B5B] dark:text-[#38BDF8]"
                      disabled={reactivateVendorMutation.isPending}
                      onClick={() => {
                        const motiv = window.prompt(
                          "Re-open AVL qualification for this vendor (moves to In Evaluation)? Enter audit reason:",
                          "Corrective audit completed — eligible for re-evaluation"
                        );
                        if (motiv !== null) {
                          reactivateVendorMutation.mutate({
                            id: selectedVendor.id,
                            motiv: motiv.trim() || undefined,
                          });
                        }
                      }}
                    >
                      <Check className="h-3.5 w-3.5" strokeWidth={1.5} />
                      <span>Re-evaluate Vendor (AVL)</span>
                    </Button>
                  )}

                {canManageSuppliers && selectedVendor.stare !== "Blocat" && (
                  <Button
                    size="sm"
                    variant="outline"
                    className="w-full gap-1.5 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30"
                    disabled={blockVendorMutation.isPending}
                    onClick={() => {
                      const reason = window.prompt("Reason for blocking this vendor (audit log):");
                      if (reason && reason.trim()) {
                        blockVendorMutation.mutate({ id: selectedVendor.id, motiv: reason.trim() });
                      }
                    }}
                  >
                    <Ban className="h-3.5 w-3.5" strokeWidth={1.5} />
                    <span>Block Vendor</span>
                  </Button>
                )}
                {canManageSuppliers && (
                  <Button
                    size="sm"
                    variant="outline"
                    className="w-full gap-1.5 text-rose-600 dark:text-rose-400 border-rose-200 dark:border-rose-900/60 hover:bg-rose-50 dark:hover:bg-rose-950/30"
                    disabled={deleteVendorMutation.isPending}
                    onClick={() => {
                      if (
                        window.confirm(
                          `Delete vendor "${selectedVendor.denumire}"? This action cannot be undone.`
                        )
                      ) {
                        deleteVendorMutation.mutate(selectedVendor.id);
                      }
                    }}
                  >
                    <Trash2 className="h-3.5 w-3.5" strokeWidth={1.5} />
                    <span>{deleteVendorMutation.isPending ? "Deleting..." : "Delete Vendor"}</span>
                  </Button>
                )}
              </div>
            );
          })()}
      </SlideOverDrawer>

      {/* Register Vendor Drawer */}
      <SlideOverDrawer
        open={drawerOpen}
        onOpenChange={(open) => {
          setDrawerOpen(open);
          if (!open) setRegisterError(null);
        }}
        title="Register Candidate Vendor"
        description="New vendors enter Pending Evaluation status and require AVL approval prior to PO issuance"
      >
        <div className="space-y-3 text-xs">
          {registerError && (
            <Alert variant="destructive" title="Registration Error">
              {registerError}
            </Alert>
          )}
          <div>
            <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-600 dark:text-zinc-400 mb-1">
              Legal Entity Name
            </label>
            <Input
              value={denumire}
              onChange={(e) => setDenumire(e.target.value)}
              placeholder="Enter legal entity name"
            />
          </div>

          <div>
            <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-600 dark:text-zinc-400 mb-1">
              Tax ID (CUI)
            </label>
            <Input
              value={codFiscal}
              onChange={(e) => setCodFiscal(e.target.value)}
              placeholder="Enter tax identification number"
              className="font-mono"
            />
          </div>

          <div>
            <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-600 dark:text-zinc-400 mb-1">
              Settlement IBAN
            </label>
            <Input
              value={iban}
              onChange={(e) => setIban(e.target.value)}
              placeholder="e.g. RO49AAAA1B31007593840000 (optional, 15–34 chars)"
              className="font-mono uppercase"
            />
          </div>

          <div>
            <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-600 dark:text-zinc-400 mb-1">
              Contract Currency
            </label>
            <select
              value={moneda}
              onChange={(e) => setMoneda(e.target.value)}
              className="flex h-8 w-full rounded-[4px] border border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#111113] text-slate-900 dark:text-zinc-100 px-2.5 py-1 text-xs font-mono"
            >
              {supportedCurrencies.slice(0, 8).map((code) => (
                <option key={code} value={code}>
                  {code}
                </option>
              ))}
            </select>
          </div>

          <div className="pt-3 border-t border-slate-200 dark:border-zinc-800 flex justify-end gap-2">
            <Button variant="outline" size="sm" onClick={() => setDrawerOpen(false)}>
              Cancel
            </Button>
            <Button
              size="sm"
              disabled={registerMutation.isPending || !denumire || !codFiscal}
              onClick={() => registerMutation.mutate()}
            >
              {registerMutation.isPending ? "Saving..." : "Submit Vendor"}
            </Button>
          </div>
        </div>
      </SlideOverDrawer>
    </div>
  );
}
