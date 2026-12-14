import React, { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { authService } from "@/services/authService";
import { comandaService } from "@/services/comandaService";
import { facturaService } from "@/services/facturaService";
import { calitateService } from "@/services/calitateService";
import { canAccessModule } from "@/lib/rbac";
import { DocumentAttachmentPanel } from "@/components/domain/DocumentAttachmentPanel";
import { getStatusLabel } from "@/components/domain/StatusBadge";
import { FileText, Receipt, ShieldAlert } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { cn, formatDisplayId } from "@/lib/utils";

type EntityType = "COMANDA" | "FACTURA" | "NCR";

export function DocumentArchiveView() {
  const currentRole = authService.getCurrentRole();
  const canOrders = canAccessModule(currentRole, "procurement_orders");
  const canInvoices = canAccessModule(currentRole, "finance_invoices");
  const canNcrs = canAccessModule(currentRole, "quality_ncr");

  const defaultType: EntityType = canOrders ? "COMANDA" : canInvoices ? "FACTURA" : "NCR";
  const [selectedType, setSelectedType] = useState<EntityType>(defaultType);
  const [selectedId, setSelectedId] = useState<string>("");

  const { data: comenzi = [] } = useQuery({
    queryKey: ["comenzi"],
    queryFn: () => comandaService.getComenzi(),
    enabled: canOrders,
  });

  const { data: facturi = [] } = useQuery({
    queryKey: ["facturi"],
    queryFn: () => facturaService.getFacturi(),
    enabled: canInvoices,
  });

  const { data: ncrs = [] } = useQuery({
    queryKey: ["ncrs"],
    queryFn: () => calitateService.getNcrs(),
    enabled: canNcrs,
  });

  React.useEffect(() => {
    if (
      selectedType === "COMANDA" &&
      comenzi.length > 0 &&
      !comenzi.some((c) => c.id === selectedId)
    ) {
      setSelectedId(comenzi[0].id);
    } else if (
      selectedType === "FACTURA" &&
      facturi.length > 0 &&
      !facturi.some((f) => f.id === selectedId)
    ) {
      setSelectedId(facturi[0].id);
    } else if (
      selectedType === "NCR" &&
      ncrs.length > 0 &&
      !ncrs.some((n) => n.idNcr === selectedId)
    ) {
      setSelectedId(ncrs[0].idNcr);
    }
  }, [selectedType, comenzi, facturi, ncrs, selectedId]);

  const activeComanda = comenzi.find((c) => c.id === selectedId);
  const activeFactura = facturi.find((f) => f.id === selectedId);
  const activeNcr = ncrs.find((n) => n.idNcr === selectedId);

  return (
    <div className="space-y-3">
      <div>
        <h1 className="text-base font-semibold tracking-tight text-slate-900 dark:text-zinc-100">
          Document Management System (DMS) Central Archive
        </h1>
        <p className="text-xs text-slate-500 dark:text-zinc-400">
          Immutable document storage linked to procurement orders, vendor invoices, and NCR dossiers
        </p>
      </div>

      <div className="bg-white dark:bg-[#111113] border border-slate-200 dark:border-zinc-800 rounded-[4px] p-3 space-y-3">
        <div className="flex flex-wrap items-center gap-1.5 border-b border-slate-200 dark:border-zinc-800 pb-2.5">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-zinc-400 mr-1">
            Entity Type:
          </span>

          {canOrders && (
            <button
              type="button"
              onClick={() => setSelectedType("COMANDA")}
              className={cn(
                "inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[4px] text-xs font-medium border transition-colors duration-100 cursor-pointer",
                selectedType === "COMANDA"
                  ? "bg-[#002B5B] text-white border-[#002B5B]"
                  : "bg-[#F8FAFC] dark:bg-[#18181B] text-slate-700 dark:text-zinc-300 border-slate-200 dark:border-zinc-800 hover:bg-[#F1F5F9]"
              )}
            >
              <FileText className="h-3.5 w-3.5" strokeWidth={1.5} />
              <span>Purchase Orders ({comenzi.length})</span>
            </button>
          )}

          {canInvoices && (
            <button
              type="button"
              onClick={() => setSelectedType("FACTURA")}
              className={cn(
                "inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[4px] text-xs font-medium border transition-colors duration-100 cursor-pointer",
                selectedType === "FACTURA"
                  ? "bg-[#002B5B] text-white border-[#002B5B]"
                  : "bg-[#F8FAFC] dark:bg-[#18181B] text-slate-700 dark:text-zinc-300 border-slate-200 dark:border-zinc-800 hover:bg-[#F1F5F9]"
              )}
            >
              <Receipt className="h-3.5 w-3.5" strokeWidth={1.5} />
              <span>Invoices AP ({facturi.length})</span>
            </button>
          )}

          {canNcrs && (
            <button
              type="button"
              onClick={() => setSelectedType("NCR")}
              className={cn(
                "inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[4px] text-xs font-medium border transition-colors duration-100 cursor-pointer",
                selectedType === "NCR"
                  ? "bg-[#002B5B] text-white border-[#002B5B]"
                  : "bg-[#F8FAFC] dark:bg-[#18181B] text-slate-700 dark:text-zinc-300 border-slate-200 dark:border-zinc-800 hover:bg-[#F1F5F9]"
              )}
            >
              <ShieldAlert className="h-3.5 w-3.5" strokeWidth={1.5} />
              <span>NCR-8D Reports ({ncrs.length})</span>
            </button>
          )}
        </div>

        <div className="grid grid-cols-12 gap-3 items-end">
          <div className="col-span-12 md:col-span-6">
            <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-600 dark:text-zinc-400 mb-1">
              Target Dossier
            </label>
            {selectedType === "COMANDA" && canOrders && (
              <select
                value={selectedId}
                onChange={(e) => setSelectedId(e.target.value)}
                className="flex h-8 w-full rounded-[4px] border border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#111113] text-slate-900 dark:text-zinc-100 px-2.5 text-xs font-mono"
              >
                {comenzi.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.numarComanda} — {c.depozit} ({getStatusLabel(c.stareComanda)})
                  </option>
                ))}
                {comenzi.length === 0 && <option value="">No orders available</option>}
              </select>
            )}

            {selectedType === "FACTURA" && canInvoices && (
              <select
                value={selectedId}
                onChange={(e) => setSelectedId(e.target.value)}
                className="flex h-8 w-full rounded-[4px] border border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#111113] text-slate-900 dark:text-zinc-100 px-2.5 text-xs font-mono"
              >
                {facturi.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.serieSiNumar} — Due: {f.dataScadenta} ({getStatusLabel(f.stareFactura)})
                  </option>
                ))}
                {facturi.length === 0 && <option value="">No invoices available</option>}
              </select>
            )}

            {selectedType === "NCR" && canNcrs && (
              <select
                value={selectedId}
                onChange={(e) => setSelectedId(e.target.value)}
                className="flex h-8 w-full rounded-[4px] border border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#111113] text-slate-900 dark:text-zinc-100 px-2.5 text-xs font-mono"
              >
                {ncrs.map((n) => (
                  <option key={n.idNcr} value={n.idNcr}>
                    {formatDisplayId(n.idNcr, { prefix: "NCR-" })} — {n.cauzaRadacina || "Pending"}{" "}
                    ({getStatusLabel(n.stareNcr)})
                  </option>
                ))}
                {ncrs.length === 0 && <option value="">No NCRs available</option>}
              </select>
            )}
          </div>

          {selectedId && (
            <div className="col-span-12 md:col-span-6 flex items-center gap-2 px-3 py-1.5 bg-[#F8FAFC] dark:bg-[#18181B] border border-slate-200 dark:border-zinc-800 rounded-[4px] text-xs text-slate-700 dark:text-zinc-300 h-8">
              <Badge variant="outline" className="font-mono text-[11px]" title={selectedId}>
                {selectedType}: {formatDisplayId(selectedId)}
              </Badge>
              {activeComanda && (
                <span className="truncate">
                  {activeComanda.numarComanda} • {activeComanda.depozit}
                </span>
              )}
              {activeFactura && (
                <span className="truncate">
                  {activeFactura.serieSiNumar} • {activeFactura.moneda}
                </span>
              )}
              {activeNcr && (
                <span className="truncate" title={activeNcr.idNcr}>
                  {formatDisplayId(activeNcr.idNcr, { prefix: "NCR-" })} •{" "}
                  {getStatusLabel(activeNcr.stareNcr)}
                </span>
              )}
            </div>
          )}
        </div>
      </div>

      {selectedId ? (
        <DocumentAttachmentPanel referintaId={selectedId} />
      ) : (
        <div className="px-4 py-3 text-slate-500 dark:text-zinc-400 bg-white dark:bg-[#111113] border border-slate-200 dark:border-zinc-800 rounded-[4px] text-xs">
          Select a dossier above to inspect or attach DMS files.
        </div>
      )}
    </div>
  );
}
