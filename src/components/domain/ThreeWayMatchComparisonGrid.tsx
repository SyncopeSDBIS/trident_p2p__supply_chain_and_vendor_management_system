import React from "react";
import { formatCurrency } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { CheckCircle2, AlertTriangle, Layers } from "lucide-react";

export interface LineItem {
  materialCod: string;
  qty: number;
  unitPrice: number;
}

export interface ThreeWayMatchComparisonProps {
  poNumber: string;
  poAmount: number;
  poCurrency: string;
  poSupplier: string;
  poLines: LineItem[];

  nirNumber: string;
  nirAmount: number;
  nirDate: string;
  nirLines: { materialCod: string; qty: number; unitPrice?: number }[];

  invNumber: string;
  invAmount: number;
  invGrossTotal?: number;
  invCurrency?: string;
  invDate: string;
  invLines: LineItem[];

  isLoading?: boolean;
  tolerancePercentage?: number;
}

export function ThreeWayMatchComparisonGrid({
  poNumber,
  poAmount,
  poCurrency,
  poSupplier,
  poLines = [],
  nirNumber,
  nirAmount,
  nirDate,
  nirLines = [],
  invNumber,
  invAmount,
  invGrossTotal,
  invCurrency,
  invDate,
  invLines = [],
  isLoading = false,
  tolerancePercentage = 2.0,
}: ThreeWayMatchComparisonProps) {
  const effectiveInvCurrency = invCurrency || poCurrency;
  const hasNir = nirLines.length > 0;
  const referenceAmount = hasNir && nirAmount > 0 ? nirAmount : poAmount;
  const deltaAmount = Math.abs(invAmount - referenceAmount);
  const baseAmount = referenceAmount > 0 ? referenceAmount : invAmount > 0 ? invAmount : 1;
  const percentageVariance = (deltaAmount / baseAmount) * 100;
  const isTotalMatchValid = percentageVariance <= tolerancePercentage;

  const allSkus = Array.from(
    new Set([
      ...poLines.map((l) => l.materialCod),
      ...nirLines.map((l) => l.materialCod),
      ...invLines.map((l) => l.materialCod),
    ])
  );

  const skuDiscrepancies = allSkus.map((sku) => {
    const poLine = poLines.find((l) => l.materialCod === sku);
    const nirLine = nirLines.find((l) => l.materialCod === sku);
    const invLine = invLines.find((l) => l.materialCod === sku);

    const poQty = poLine?.qty ?? 0;
    const nirQty = nirLine?.qty ?? 0;
    const invQty = invLine?.qty ?? 0;

    const poPrice = poLine?.unitPrice ?? 0;
    const invPrice = invLine?.unitPrice ?? 0;

    const refQty = hasNir ? nirQty : poQty;
    const qtyDiff = Math.abs(invQty - refQty);
    const qtyVariancePct = refQty > 0 ? (qtyDiff / refQty) * 100 : qtyDiff > 0 ? 100 : 0;

    const priceDiff = Math.abs(invPrice - poPrice);
    const priceVariancePct = poPrice > 0 ? (priceDiff / poPrice) * 100 : 0;

    const isSkuValid =
      qtyVariancePct <= tolerancePercentage &&
      (priceVariancePct <= tolerancePercentage || poPrice === 0);

    return {
      sku,
      poQty,
      nirQty,
      invQty,
      poPrice,
      invPrice,
      isSkuValid,
    };
  });

  const hasSkuDiscrepancies = skuDiscrepancies.some((d) => !d.isSkuValid);
  const isMatchValid = isTotalMatchValid && (!hasSkuDiscrepancies || allSkus.length === 0);
  const isPendingNirOnly = isMatchValid && !hasNir;

  return (
    <div className="space-y-3">
      {/* 3-Column Structural Comparison Strip */}
      <div className="grid grid-cols-1 md:grid-cols-3 border border-slate-200 dark:border-zinc-800 rounded-[4px] bg-white dark:bg-[#111113] divide-y md:divide-y-0 md:divide-x divide-slate-200 dark:divide-zinc-800">
        {/* Column 1: PO */}
        <div className="p-3">
          <div className="flex items-center justify-between border-b border-slate-200 dark:border-zinc-800 pb-2 mb-2">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-zinc-400">
              1. Purchase Order
            </span>
            <Badge variant="outline" className="font-mono text-[11px]">
              {poNumber || "N/A"}
            </Badge>
          </div>
          <div className="text-xs space-y-1 mb-3 text-slate-600 dark:text-zinc-400">
            <div className="flex justify-between">
              <span>Vendor</span>
              <span className="font-medium text-slate-900 dark:text-zinc-100 truncate max-w-[180px]">
                {poSupplier || "—"}
              </span>
            </div>
            <div className="flex justify-between">
              <span>PO Total</span>
              <span className="font-semibold text-slate-900 dark:text-zinc-100 tabular-nums">
                {formatCurrency(poAmount, poCurrency)}
              </span>
            </div>
          </div>
          <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 dark:text-zinc-500 mb-1">
            Order Lines
          </div>
          <ul className="text-xs divide-y divide-slate-100 dark:divide-zinc-800 max-h-40 overflow-y-auto">
            {poLines.map((l) => (
              <li key={l.materialCod} className="py-1 flex justify-between tabular-nums">
                <span className="font-mono text-[12px] text-slate-800 dark:text-zinc-200">
                  {l.materialCod} × {l.qty}
                </span>
                <span className="text-slate-500 dark:text-zinc-400">
                  @{formatCurrency(l.unitPrice, effectiveInvCurrency)}
                </span>
              </li>
            ))}
            {poLines.length === 0 && (
              <li className="py-1 text-slate-400 dark:text-zinc-500">No PO lines recorded.</li>
            )}
          </ul>
        </div>

        {/* Column 2: NIR */}
        <div className="p-3">
          <div className="flex items-center justify-between border-b border-slate-200 dark:border-zinc-800 pb-2 mb-2">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-zinc-400">
              2. Goods Receipt (NIR)
            </span>
            <Badge variant="outline" className="font-mono text-[11px]">
              {nirNumber || "NO-NIR"}
            </Badge>
          </div>
          <div className="text-xs space-y-1 mb-3 text-slate-600 dark:text-zinc-400">
            <div className="flex justify-between">
              <span>Receipt Date</span>
              <span className="font-medium text-slate-900 dark:text-zinc-100 tabular-nums">
                {nirDate || "—"}
              </span>
            </div>
            <div className="flex justify-between">
              <span>Received Value</span>
              <span className="font-semibold text-slate-900 dark:text-zinc-100 tabular-nums">
                {formatCurrency(nirAmount, poCurrency)}
              </span>
            </div>
          </div>
          <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 dark:text-zinc-500 mb-1">
            Warehouse Lines
          </div>
          <ul className="text-xs divide-y divide-slate-100 dark:divide-zinc-800 max-h-40 overflow-y-auto">
            {nirLines.map((l) => (
              <li key={l.materialCod} className="py-1 flex justify-between tabular-nums">
                <span className="font-mono text-[12px] text-slate-800 dark:text-zinc-200">
                  {l.materialCod} × {l.qty}
                </span>
                <span className="text-emerald-700 dark:text-emerald-400 font-medium">OK</span>
              </li>
            ))}
            {nirLines.length === 0 && (
              <li className="py-1 text-slate-400 dark:text-zinc-500">No receipt lines recorded.</li>
            )}
          </ul>
        </div>

        {/* Column 3: Invoice */}
        <div className="p-3">
          <div className="flex items-center justify-between border-b border-slate-200 dark:border-zinc-800 pb-2 mb-2">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-zinc-400">
              3. Supplier Invoice
            </span>
            <Badge variant="outline" className="font-mono text-[11px]">
              {invNumber || "N/A"}
            </Badge>
          </div>
          <div className="text-xs space-y-1 mb-3 text-slate-600 dark:text-zinc-400">
            <div className="flex justify-between">
              <span>Issue Date</span>
              <span className="font-medium text-slate-900 dark:text-zinc-100 tabular-nums">
                {invDate || "—"}
              </span>
            </div>
            <div className="flex justify-between">
              <span>Lines Net (ex-VAT)</span>
              <span className="font-semibold text-slate-900 dark:text-zinc-100 tabular-nums">
                {formatCurrency(invAmount, effectiveInvCurrency)}
              </span>
            </div>
            {invGrossTotal !== undefined &&
              invGrossTotal > 0 &&
              Math.abs(invGrossTotal - invAmount) > 0.01 && (
                <div className="flex justify-between text-[11px] text-slate-500 dark:text-zinc-400">
                  <span>Invoice Gross (incl. VAT)</span>
                  <span className="tabular-nums">
                    {formatCurrency(invGrossTotal, effectiveInvCurrency)}
                  </span>
                </div>
              )}
          </div>
          <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 dark:text-zinc-500 mb-1">
            Invoice Lines
          </div>
          <ul className="text-xs divide-y divide-slate-100 dark:divide-zinc-800 max-h-40 overflow-y-auto">
            {invLines.map((l) => (
              <li key={l.materialCod} className="py-1 flex justify-between tabular-nums">
                <span className="font-mono text-[12px] text-slate-800 dark:text-zinc-200">
                  {l.materialCod} × {l.qty}
                </span>
                <span className="text-slate-500 dark:text-zinc-400">
                  @{formatCurrency(l.unitPrice, effectiveInvCurrency)}
                </span>
              </li>
            ))}
            {invLines.length === 0 && (
              <li className="py-1 text-slate-400 dark:text-zinc-500">No invoice lines recorded.</li>
            )}
          </ul>
        </div>
      </div>

      {/* SKU-by-SKU Line Matching Table */}
      {allSkus.length > 0 && (
        <div className="bg-white dark:bg-[#111113] border border-slate-200 dark:border-zinc-800 rounded-[4px] overflow-hidden">
          <div className="flex items-center gap-1.5 px-3 py-2 border-b border-slate-200 dark:border-zinc-800 bg-[#F8FAFC] dark:bg-[#18181B]">
            <Layers className="h-3.5 w-3.5 text-slate-500 dark:text-zinc-400" strokeWidth={1.5} />
            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-600 dark:text-zinc-300">
              Line-Item Reconciliation Matrix (SKU)
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs divide-y divide-slate-200 dark:divide-zinc-800 tabular-nums">
              <thead className="bg-[#F1F5F9] dark:bg-[#18181B] text-slate-500 dark:text-zinc-400 text-[11px] uppercase tracking-wider text-left">
                <tr>
                  <th className="px-3 py-1.5 font-semibold">SKU</th>
                  <th className="px-3 py-1.5 font-semibold text-right">PO Qty</th>
                  <th className="px-3 py-1.5 font-semibold text-right">NIR Qty</th>
                  <th className="px-3 py-1.5 font-semibold text-right">Inv Qty</th>
                  <th className="px-3 py-1.5 font-semibold text-right">PO Unit Price</th>
                  <th className="px-3 py-1.5 font-semibold text-right">Inv Unit Price</th>
                  <th className="px-3 py-1.5 font-semibold text-right">Match Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-zinc-800">
                {skuDiscrepancies.map((d) => (
                  <tr
                    key={d.sku}
                    className={
                      d.isSkuValid
                        ? "hover:bg-[#F1F5F9] dark:hover:bg-[#18181B]"
                        : "bg-rose-500/5 hover:bg-rose-500/10"
                    }
                  >
                    <td className="px-3 py-1.5 font-mono text-[12px] font-semibold text-slate-900 dark:text-zinc-100">
                      {d.sku}
                    </td>
                    <td className="px-3 py-1.5 text-right">{d.poQty}</td>
                    <td className="px-3 py-1.5 text-right">{d.nirQty}</td>
                    <td className="px-3 py-1.5 text-right font-semibold">{d.invQty}</td>
                    <td className="px-3 py-1.5 text-right">
                      {formatCurrency(d.poPrice, poCurrency)}
                    </td>
                    <td className="px-3 py-1.5 text-right font-semibold">
                      {formatCurrency(d.invPrice, effectiveInvCurrency)}
                    </td>
                    <td className="px-3 py-1.5 text-right">
                      <Badge variant={d.isSkuValid ? "success" : "destructive"}>
                        {d.isSkuValid ? "Matched" : "Variance"}
                      </Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Variance Summary Strip */}
      <div
        className={`px-3 py-2.5 rounded-[4px] border text-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 ${
          isLoading
            ? "bg-slate-500/10 border-slate-300 dark:border-zinc-700 text-slate-600 dark:text-zinc-300"
            : isPendingNirOnly
              ? "bg-amber-500/10 border-amber-500/25 text-amber-800 dark:text-amber-300"
              : isMatchValid
                ? "bg-emerald-500/10 border-emerald-500/20 text-emerald-800 dark:text-emerald-300"
                : "bg-rose-500/10 border-rose-500/20 text-rose-800 dark:text-rose-300"
        }`}
      >
        <div className="flex items-center gap-2">
          {isLoading ? (
            <Layers className="h-4 w-4 text-slate-500 shrink-0 animate-pulse" strokeWidth={1.5} />
          ) : isPendingNirOnly ? (
            <AlertTriangle
              className="h-4 w-4 text-amber-600 dark:text-amber-400 shrink-0"
              strokeWidth={1.5}
            />
          ) : isMatchValid ? (
            <CheckCircle2
              className="h-4 w-4 text-emerald-600 dark:text-emerald-400 shrink-0"
              strokeWidth={1.5}
            />
          ) : (
            <AlertTriangle
              className="h-4 w-4 text-rose-600 dark:text-rose-400 shrink-0"
              strokeWidth={1.5}
            />
          )}
          <div>
            <span className="font-semibold">
              {isLoading
                ? "Loading PO, NIR, and Invoice line items..."
                : isPendingNirOnly
                  ? "PO ↔ Invoice Lines Match (±2.0%) — Awaiting Warehouse NIR"
                  : isMatchValid
                    ? "3-Way Match Within Tolerance (±2.0%)"
                    : "Discrepancy Detected — Tolerance Exceeded or Line Mismatch"}
            </span>
            {!isLoading && (
              <span className="text-xs opacity-90 sm:ml-2 tabular-nums block sm:inline">
                Delta: {formatCurrency(deltaAmount, poCurrency)} ({percentageVariance.toFixed(2)}% •
                Max {tolerancePercentage.toFixed(2)}%)
              </span>
            )}
          </div>
        </div>

        <Badge
          variant={
            isLoading
              ? "outline"
              : isPendingNirOnly
                ? "warning"
                : isMatchValid
                  ? "success"
                  : "destructive"
          }
        >
          {isLoading
            ? "Calculating..."
            : isPendingNirOnly
              ? "Awaiting NIR"
              : isMatchValid
                ? "Reconcilable"
                : "Match Blocked"}
        </Badge>
      </div>
    </div>
  );
}
