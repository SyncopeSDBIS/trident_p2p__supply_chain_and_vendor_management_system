import React, { useState } from "react";
import { ComandaDetaliiDTO } from "@/models/comanda.models";
import { ShipmentTimelineData, mapComandaToExpediereTimeline } from "@/models/shipment.models";
import { Truck, MapPin, AlertCircle, Check } from "lucide-react";
import { cn } from "@/lib/utils";

export interface TridentShipmentTimelineProps {
  comanda?: ComandaDetaliiDTO;
  timelineData?: ShipmentTimelineData;
  supplierName?: string;
  supplierCity?: string;
  className?: string;
}

export function TridentShipmentTimeline({
  comanda,
  timelineData: propTimelineData,
  supplierName,
  supplierCity,
  className = "",
}: TridentShipmentTimelineProps) {
  const [selectedExpediereIndex, setSelectedExpediereIndex] = useState(0);

  const data: ShipmentTimelineData = propTimelineData
    ? propTimelineData
    : comanda
      ? mapComandaToExpediereTimeline(comanda, selectedExpediereIndex, supplierName, supplierCity)
      : {
          awbNumber: "N/A",
          carrier: "Unassigned",
          orderNumber: "N/A",
          supplierName: supplierName || "Vendor",
          routeOrigin: "Origin",
          routeDestination: "Destination",
          etaLabel: "Estimated Delivery",
          etaValue: "Pending",
          activeStep: 1,
          isAllCompleted: false,
          steps: [
            { id: 1, title: "Order Confirmed", time: "Pending", state: "pending" },
            { id: 2, title: "WMS & AWB Prep", time: "Pending", state: "pending" },
            { id: 3, title: "In Transit", time: "Pending", state: "pending" },
            { id: 4, title: "Delivered", time: "Pending", state: "pending" },
          ],
          hasExpediereRecord: false,
          expedieriCount: 0,
        };

  return (
    <div
      role="region"
      aria-label="Shipment AWB Timeline"
      className={cn(
        "bg-white dark:bg-[#111113] border border-slate-200 dark:border-zinc-800 rounded-[4px] p-3 w-full space-y-3",
        className
      )}
    >
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-200 dark:border-zinc-800 pb-2.5">
        <div className="space-y-1 min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 bg-[#F1F5F9] dark:bg-[#18181B] border border-slate-200 dark:border-zinc-700 text-slate-800 dark:text-zinc-200 text-[11px] font-mono font-semibold px-2 py-0.5 rounded-[2px]">
              <Truck className="w-3 h-3" strokeWidth={1.5} />
              {data.hasExpediereRecord ? `AWB #${data.awbNumber}` : "AWB Pending"} • {data.carrier}
            </span>
            <span className="text-xs font-semibold text-slate-900 dark:text-zinc-100 font-mono">
              {data.orderNumber}
            </span>
            <span className="text-xs text-slate-500 dark:text-zinc-400 truncate">
              {data.supplierName}
            </span>
          </div>

          <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-zinc-400">
            <MapPin className="w-3 h-3 shrink-0" strokeWidth={1.5} />
            <span>
              {data.routeOrigin} → {data.routeDestination}
            </span>
          </div>

          {comanda && comanda.expedieri && comanda.expedieri.length > 1 && (
            <div className="flex items-center gap-1.5 pt-1">
              <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 dark:text-zinc-500">
                Shipments ({comanda.expedieri.length}):
              </span>
              {comanda.expedieri.map((exp, idx) => (
                <button
                  key={exp.nrAwb || idx}
                  type="button"
                  onClick={() => setSelectedExpediereIndex(idx)}
                  className={cn(
                    "text-[11px] px-2 py-0.5 rounded-[2px] font-mono font-semibold border transition-colors duration-100 cursor-pointer",
                    selectedExpediereIndex === idx
                      ? "bg-[#002B5B] text-white border-[#002B5B]"
                      : "bg-[#F8FAFC] dark:bg-[#18181B] text-slate-700 dark:text-zinc-300 border-slate-200 dark:border-zinc-800 hover:bg-[#F1F5F9]"
                  )}
                >
                  #{exp.nrAwb || idx + 1}
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="text-left sm:text-right bg-[#F8FAFC] dark:bg-[#18181B] border border-slate-200 dark:border-zinc-800 px-2.5 py-1.5 rounded-[4px] shrink-0">
          <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-500 dark:text-zinc-400">
            {data.etaLabel}
          </div>
          <div className="text-xs font-semibold tabular-nums text-[#002B5B] dark:text-sky-300">
            {data.etaValue}
          </div>
        </div>
      </div>

      {data.isTerminalBlocked && (
        <div className="p-2 bg-rose-500/10 border border-rose-500/20 rounded-[4px] flex items-center gap-2 text-xs text-rose-700 dark:text-rose-400">
          <AlertCircle className="w-3.5 h-3.5 shrink-0" strokeWidth={1.5} />
          <span>{data.terminalReason}</span>
        </div>
      )}

      {/* Dense 4-Step Structural Grid */}
      <ol className="grid grid-cols-1 sm:grid-cols-4 gap-2 list-none p-0 m-0">
        {data.steps.map((step) => {
          const isDone = step.state === "done";
          const isActive = step.state === "active";
          return (
            <li
              key={step.id}
              aria-current={isActive ? "step" : undefined}
              className={cn(
                "flex items-center gap-2 px-2.5 py-2 rounded-[4px] border text-xs",
                isDone
                  ? "bg-emerald-500/10 border-emerald-500/20 text-emerald-800 dark:text-emerald-300"
                  : isActive
                    ? "bg-[#002B5B]/10 border-[#002B5B]/30 text-[#002B5B] dark:bg-[#002B5B]/40 dark:border-sky-400/40 dark:text-sky-300"
                    : "bg-[#F8FAFC] dark:bg-[#18181B] border-slate-200 dark:border-zinc-800 text-slate-400 dark:text-zinc-500"
              )}
            >
              <span
                className={cn(
                  "h-5 w-5 rounded-[2px] flex items-center justify-center shrink-0 font-mono text-[11px] font-semibold",
                  isDone
                    ? "bg-emerald-600 text-white"
                    : isActive
                      ? "bg-[#002B5B] text-white"
                      : "bg-slate-200 dark:bg-zinc-700 text-slate-600 dark:text-zinc-300"
                )}
              >
                {isDone ? <Check className="h-3 w-3" strokeWidth={2} /> : step.id}
              </span>
              <div className="min-w-0">
                <div className="font-semibold truncate">{step.title}</div>
                <div className="text-[11px] opacity-80 tabular-nums truncate">{step.time}</div>
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
