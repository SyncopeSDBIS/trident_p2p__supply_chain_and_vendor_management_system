import React from "react";
import { Check, Clock } from "lucide-react";
import { cn } from "@/lib/utils";

interface ApprovalStep {
  label: string;
  role: string;
  completed: boolean;
  active: boolean;
  signer?: string;
  date?: string;
}

export function ApprovalWorkflowVisualizer({
  stareComanda,
  totalAmount,
  signerName,
  approvalDate,
}: {
  stareComanda: string;
  totalAmount: number;
  signerName?: string;
  approvalDate?: string;
}) {
  const isRequested = stareComanda === "Solicitat";
  const isApprovedOrBeyond = [
    "Aprobat",
    "Confirmat",
    "InTranzit",
    "Expediat",
    "Receptionat",
    "ReceptionatPartial",
    "Inchis",
  ].includes(stareComanda);

  const thresholdLabel =
    totalAmount > 50000
      ? "Threshold > 50,000 RON (System Admin)"
      : "Threshold <= 50,000 RON (Procurement / Admin)";

  const steps: ApprovalStep[] = [
    {
      label: "1. Drafted",
      role: "Procurement Officer",
      completed: true,
      active: false,
    },
    {
      label: "2. Budget Approval",
      role: thresholdLabel,
      completed: isApprovedOrBeyond,
      active: isRequested,
      signer: signerName,
      date: approvalDate,
    },
    {
      label: "3. Vendor Ack",
      role: "Promised Delivery",
      completed: [
        "Confirmat",
        "InTranzit",
        "Expediat",
        "Receptionat",
        "ReceptionatPartial",
        "Inchis",
      ].includes(stareComanda),
      active: stareComanda === "Aprobat",
    },
    {
      label: "4. Fulfillment & Close",
      role: "P2P Lifecycle",
      completed: stareComanda === "Inchis",
      active: ["Confirmat", "InTranzit", "Expediat", "Receptionat", "ReceptionatPartial"].includes(
        stareComanda
      ),
    },
  ];

  return (
    <div className="bg-white dark:bg-[#111113] border border-slate-200 dark:border-zinc-800 rounded-[4px] p-3">
      <div className="flex items-center justify-between mb-2">
        <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-zinc-400">
          Approval & Lifecycle Flow
        </span>
        <span className="text-[11px] font-mono text-slate-600 dark:text-zinc-300 tabular-nums">
          {thresholdLabel}
        </span>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
        {steps.map((s, idx) => (
          <div
            key={idx}
            className={cn(
              "flex flex-col px-2.5 py-2 rounded-[4px] border text-xs transition-colors duration-100",
              s.completed
                ? "bg-emerald-500/10 border-emerald-500/20 text-emerald-800 dark:text-emerald-300"
                : s.active
                  ? "bg-amber-500/10 border-amber-500/30 text-amber-800 dark:text-amber-300"
                  : "bg-[#F8FAFC] dark:bg-[#18181B] border-slate-200 dark:border-zinc-800 text-slate-400 dark:text-zinc-500"
            )}
          >
            <div className="flex items-center justify-between font-semibold mb-0.5">
              <span>{s.label}</span>
              {s.completed ? (
                <Check
                  className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400"
                  strokeWidth={1.5}
                />
              ) : s.active ? (
                <Clock
                  className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400"
                  strokeWidth={1.5}
                />
              ) : (
                <span className="h-1.5 w-1.5 rounded-full bg-slate-300 dark:bg-zinc-600" />
              )}
            </div>
            <span className="text-[11px] opacity-85 truncate">{s.role}</span>
            {s.signer && (
              <span className="text-[10px] font-mono opacity-75 mt-0.5 truncate">
                Signed: {s.signer}
              </span>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
