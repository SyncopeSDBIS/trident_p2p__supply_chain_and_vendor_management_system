import React, { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { nirService } from "@/services/nirService";
import { comandaService } from "@/services/comandaService";
import { authService } from "@/services/authService";
import { canAccessModule } from "@/lib/rbac";
import { NIRListItemDTO } from "@/models/factura.models";
import { DataTable } from "@/components/domain/DataTable";
import { StatusBadge } from "@/components/domain/StatusBadge";
import { SlideOverDrawer } from "@/components/ui/slide-over-drawer";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Alert } from "@/components/ui/alert";
import { useUiStore } from "@/store/useUiStore";
import { formatDate, formatDisplayId } from "@/lib/utils";
import { ColumnDef } from "@tanstack/react-table";
import { CheckCircle2, ExternalLink, Plus, RotateCcw } from "lucide-react";

export function NirListView() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const pushToast = useUiStore((s) => s.pushToast);
  const currentRole = authService.getCurrentRole();
  const canReadOrders = canAccessModule(currentRole, "procurement_orders");
  const [selectedNir, setSelectedNir] = useState<NIRListItemDTO | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [newPoId, setNewPoId] = useState("");
  const [newMaterial, setNewMaterial] = useState("");
  const [newQty, setNewQty] = useState("10");
  const [newUnit, setNewUnit] = useState("BUC");
  const [newDate, setNewDate] = useState(new Date().toISOString().split("T")[0]);

  const {
    data: niruri = [],
    isLoading,
    error,
  } = useQuery({
    queryKey: ["niruri"],
    queryFn: () => nirService.getNiruri(),
  });

  const { data: linkedPoDetail } = useQuery({
    queryKey: ["comanda", selectedNir?.comandaId],
    queryFn: () => comandaService.getComandaById(selectedNir!.comandaId),
    enabled: !!selectedNir?.comandaId && canReadOrders,
    staleTime: 60000,
  });

  const { data: comenzi = [] } = useQuery({
    queryKey: ["comenzi"],
    queryFn: () => comandaService.getComenzi(),
    enabled: createOpen && canReadOrders,
    staleTime: 60000,
  });

  const createNirMutation = useMutation({
    mutationFn: () =>
      nirService.creeazaNir({
        comandaId: newPoId,
        dataReception: newDate,
        linii: [
          {
            materialCod: newMaterial.trim().toUpperCase(),
            cantitateReceptionata: Number(newQty),
            unitateMasura: newUnit.trim().toUpperCase(),
          },
        ],
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["niruri"] });
      setCreateOpen(false);
      setNewMaterial("");
      pushToast({
        variant: "success",
        title: "NIR Created",
        description: "Manual warehouse receipt registered.",
      });
    },
    onError: (err: any) => {
      pushToast({
        variant: "error",
        title: "NIR Creation Failed",
        description: err?.detail || err?.error || "Verify PO and material SKU.",
      });
    },
  });

  const postNirMutation = useMutation({
    mutationFn: (id: string) => nirService.contabilizeaza(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["niruri"] });
      setSelectedNir(null);
      pushToast({
        variant: "success",
        title: "NIR Posted",
        description: "Goods receipt posted to accounting.",
      });
    },
    onError: (err: any) => {
      pushToast({
        variant: "error",
        title: "Posting Failed",
        description: err?.detail || err?.error || "NIR must be reconciled first.",
      });
    },
  });

  const reverseNirMutation = useMutation({
    mutationFn: ({ id, motiv }: { id: string; motiv: string }) => nirService.storneaza(id, motiv),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["niruri"] });
      setSelectedNir(null);
      pushToast({
        variant: "info",
        title: "NIR Reversed",
        description: "Goods receipt marked as Stornat.",
      });
    },
    onError: (err: any) => {
      pushToast({
        variant: "error",
        title: "Reversal Failed",
        description: err?.detail || err?.error || "Cannot reverse this NIR.",
      });
    },
  });

  const columns: ColumnDef<NIRListItemDTO>[] = [
    {
      accessorKey: "numarNIR",
      header: "NIR #",
      cell: ({ row }) => (
        <span className="font-mono text-[12px] font-semibold text-slate-900 dark:text-zinc-100">
          {row.original.numarNIR}
        </span>
      ),
    },
    {
      accessorKey: "dataReception",
      header: "Reception Date",
      cell: ({ row }) => (
        <span className="tabular-nums text-slate-600 dark:text-zinc-400">
          {formatDate(row.original.dataReception)}
        </span>
      ),
    },
    {
      accessorKey: "comandaId",
      header: "Purchase Order ID",
      cell: ({ row }) => (
        <span
          className="font-mono text-[12px] text-slate-600 dark:text-zinc-400"
          title={row.original.comandaId}
        >
          {formatDisplayId(row.original.comandaId)}
        </span>
      ),
    },
    {
      id: "receivedLines",
      accessorFn: (row) => row.linii?.length ?? 0,
      header: "Received Lines",
      cell: ({ row }) => {
        const lines = row.original.linii || [];
        if (lines.length === 0) {
          return <span className="text-slate-400 dark:text-zinc-500">0 lines</span>;
        }
        const first = lines[0];
        const qty = Number(first.cantitateReceptionata);
        const formattedQty = Number.isFinite(qty)
          ? qty.toLocaleString("en-US", { maximumFractionDigits: 2 })
          : first.cantitateReceptionata;
        return (
          <div className="flex items-center gap-1.5 min-w-0 tabular-nums">
            <span className="inline-flex items-center px-1.5 py-0.5 rounded-[3px] bg-slate-100 dark:bg-zinc-800 font-mono text-[11px] font-semibold text-slate-800 dark:text-zinc-200 shrink-0">
              {lines.length} {lines.length === 1 ? "line" : "lines"}
            </span>
            <span className="font-mono text-[11.5px] text-slate-600 dark:text-zinc-400 truncate">
              {first.codMaterial} · {formattedQty} {first.unitateMasura}
              {lines.length > 1 ? ` (+${lines.length - 1})` : ""}
            </span>
          </div>
        );
      },
    },
    {
      accessorKey: "stareNIR",
      header: "Status",
      cell: ({ row }) => <StatusBadge status={row.original.stareNIR} />,
    },
  ];

  return (
    <div className="space-y-3">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <h1 className="text-base font-semibold tracking-tight text-slate-900 dark:text-zinc-100">
            Goods Receipt Notes Register (NIR)
          </h1>
          <p className="text-xs text-slate-500 dark:text-zinc-400">
            Primary warehouse receipt records issued via Transactional Outbox or manual dock intake
          </p>
        </div>
        <Button size="sm" onClick={() => setCreateOpen(true)} className="gap-1.5 shrink-0">
          <Plus className="h-3.5 w-3.5" strokeWidth={1.5} />
          <span>New Goods Receipt (NIR)</span>
        </Button>
      </div>

      {error && (
        <Alert variant="destructive" title="Server Communication Error">
          Unable to load goods receipt notes (NIR).
        </Alert>
      )}

      <DataTable
        columns={columns}
        data={niruri}
        loading={isLoading}
        onRowClick={(nir) => setSelectedNir(nir)}
        searchPlaceholder="Filter goods receipts by NIR #, PO ID..."
        emptyTitle="No goods receipt notes (NIR) found."
        emptyDescription="NIR records are emitted automatically upon warehouse dock reception."
        emptyPrimaryAction={
          canReadOrders
            ? {
                label: "View Purchase Orders",
                href: "/procurement/orders",
              }
            : undefined
        }
      />

      <SlideOverDrawer
        open={!!selectedNir}
        onOpenChange={(open) => !open && setSelectedNir(null)}
        title={selectedNir ? `NIR Inspector • ${selectedNir.numarNIR}` : ""}
        description={selectedNir ? `PO ID: ${formatDisplayId(selectedNir.comandaId)}` : ""}
      >
        {selectedNir && (
          <div className="space-y-3 text-xs">
            <div className="flex items-center justify-between px-3 py-2 bg-[#F8FAFC] dark:bg-[#18181B] rounded-[4px] border border-slate-200 dark:border-zinc-800">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-zinc-400">
                Receipt Status
              </span>
              <StatusBadge status={selectedNir.stareNIR} />
            </div>

            <div className="border border-slate-200 dark:border-zinc-800 rounded-[4px] divide-y divide-slate-200 dark:divide-zinc-800">
              <div className="flex justify-between px-3 py-2">
                <span className="text-slate-500 dark:text-zinc-400">Linked PO</span>
                {canReadOrders ? (
                  <button
                    type="button"
                    onClick={() => {
                      navigate(`/procurement/orders/${selectedNir.comandaId}`);
                      setSelectedNir(null);
                    }}
                    className="inline-flex items-center gap-1 font-mono text-[11.5px] font-semibold text-[#002B5B] dark:text-[#38BDF8] hover:underline cursor-pointer"
                  >
                    <span>
                      {linkedPoDetail?.numarComanda || formatDisplayId(selectedNir.comandaId)}
                    </span>
                    <ExternalLink className="h-3 w-3" strokeWidth={1.5} />
                  </button>
                ) : (
                  <span className="font-mono text-[11px]">
                    {formatDisplayId(selectedNir.comandaId)}
                  </span>
                )}
              </div>
              {linkedPoDetail?.furnizorDenumire && (
                <div className="flex justify-between gap-2 px-3 py-2">
                  <span className="text-slate-500 dark:text-zinc-400">Supplier</span>
                  <span className="font-medium text-right truncate">
                    {linkedPoDetail.furnizorDenumire}
                  </span>
                </div>
              )}
              {linkedPoDetail?.depozit && (
                <div className="flex justify-between px-3 py-2">
                  <span className="text-slate-500 dark:text-zinc-400">Warehouse</span>
                  <span className="font-medium">{linkedPoDetail.depozit}</span>
                </div>
              )}
              <div className="flex justify-between px-3 py-2">
                <span className="text-slate-500 dark:text-zinc-400">Reception Date</span>
                <span className="tabular-nums font-medium">
                  {formatDate(selectedNir.dataReception)}
                </span>
              </div>
              <div className="flex justify-between px-3 py-2">
                <span className="text-slate-500 dark:text-zinc-400">Source Event ID</span>
                <span className="font-mono text-[11px]" title={selectedNir.eventSursaId}>
                  {formatDisplayId(selectedNir.eventSursaId)}
                </span>
              </div>
            </div>

            <div className="border border-slate-200 dark:border-zinc-800 rounded-[4px] overflow-hidden">
              <div className="px-3 py-1.5 bg-[#F8FAFC] dark:bg-[#18181B] border-b border-slate-200 dark:border-zinc-800 text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-zinc-400">
                Received Physical Lots ({selectedNir.linii?.length || 0})
              </div>
              <table className="w-full text-xs tabular-nums">
                <thead className="bg-[#F1F5F9] dark:bg-[#18181B] text-[10px] uppercase text-slate-500 dark:text-zinc-400">
                  <tr>
                    <th className="px-2.5 py-1 text-left">SKU</th>
                    <th className="px-2.5 py-1 text-right">Received</th>
                    <th className="px-2.5 py-1 text-left">UoM</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-zinc-800">
                  {(selectedNir.linii || []).map((l, idx) => (
                    <tr key={idx}>
                      <td className="px-2.5 py-1.5 font-mono font-medium">{l.codMaterial}</td>
                      <td className="px-2.5 py-1.5 text-right font-semibold">
                        {l.cantitateReceptionata}
                      </td>
                      <td className="px-2.5 py-1.5 font-mono text-slate-500 dark:text-zinc-400">
                        {l.unitateMasura}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="space-y-2">
              {String(selectedNir.stareNIR) === "Reconciliat" && (
                <Button
                  size="sm"
                  className="w-full gap-1.5"
                  disabled={postNirMutation.isPending}
                  onClick={() => postNirMutation.mutate(selectedNir.id)}
                >
                  <CheckCircle2 className="h-3.5 w-3.5" strokeWidth={1.5} />
                  <span>Post to Accounting (Contabilizare)</span>
                </Button>
              )}

              {String(selectedNir.stareNIR) !== "Contabilizat" &&
                String(selectedNir.stareNIR) !== "Stornat" && (
                  <Button
                    size="sm"
                    variant="outline"
                    className="w-full gap-1.5 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30"
                    disabled={reverseNirMutation.isPending}
                    onClick={() => {
                      const motiv = window.prompt("Reason for reversing (Stornare) this NIR:");
                      if (motiv && motiv.trim()) {
                        reverseNirMutation.mutate({ id: selectedNir.id, motiv: motiv.trim() });
                      }
                    }}
                  >
                    <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.5} />
                    <span>Reverse NIR (Stornare)</span>
                  </Button>
                )}

              {canReadOrders && (
                <Button
                  size="sm"
                  variant="outline"
                  className="w-full gap-1.5"
                  onClick={() => {
                    navigate(`/procurement/orders/${selectedNir.comandaId}`);
                    setSelectedNir(null);
                  }}
                >
                  <ExternalLink className="h-3.5 w-3.5" strokeWidth={1.5} />
                  <span>Open Linked Purchase Order</span>
                </Button>
              )}
            </div>
          </div>
        )}
      </SlideOverDrawer>

      {/* Create Manual NIR Drawer */}
      <SlideOverDrawer
        open={createOpen}
        onOpenChange={setCreateOpen}
        title="Register Manual Goods Receipt (NIR)"
        description="Record physical dock reception against an existing Purchase Order"
      >
        <div className="space-y-3 text-xs">
          <div className="space-y-1">
            <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-600 dark:text-zinc-400">
              Purchase Order *
            </label>
            <select
              value={newPoId}
              onChange={(e) => setNewPoId(e.target.value)}
              className="flex h-8 w-full rounded-[4px] border border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#111113] text-slate-900 dark:text-zinc-100 px-2.5 text-xs font-mono"
            >
              <option value="">Select Purchase Order...</option>
              {comenzi.map((po) => (
                <option key={po.id} value={po.id}>
                  {po.numarComanda} — {po.depozit} ({po.stareComanda})
                </option>
              ))}
            </select>
          </div>
          <div className="space-y-1">
            <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-600 dark:text-zinc-400">
              Reception Date *
            </label>
            <Input type="date" value={newDate} onChange={(e) => setNewDate(e.target.value)} />
          </div>
          <div className="space-y-1">
            <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-600 dark:text-zinc-400">
              Material SKU *
            </label>
            <Input
              value={newMaterial}
              onChange={(e) => setNewMaterial(e.target.value)}
              placeholder="e.g. MAT-001-A"
              className="font-mono uppercase"
            />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div className="space-y-1">
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-600 dark:text-zinc-400">
                Received Qty *
              </label>
              <Input
                type="number"
                min="0.01"
                step="0.01"
                value={newQty}
                onChange={(e) => setNewQty(e.target.value)}
              />
            </div>
            <div className="space-y-1">
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-600 dark:text-zinc-400">
                Unit of Measure *
              </label>
              <Input
                value={newUnit}
                onChange={(e) => setNewUnit(e.target.value)}
                placeholder="BUC / KG / M"
                className="font-mono uppercase"
              />
            </div>
          </div>
          <Button
            size="sm"
            className="w-full mt-2"
            disabled={
              createNirMutation.isPending || !newPoId || !newMaterial.trim() || Number(newQty) <= 0
            }
            onClick={() => createNirMutation.mutate()}
          >
            {createNirMutation.isPending ? "Registering..." : "Create Goods Receipt (NIR)"}
          </Button>
        </div>
      </SlideOverDrawer>
    </div>
  );
}
