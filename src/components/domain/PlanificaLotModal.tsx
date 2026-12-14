import React, { useState, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Alert } from "@/components/ui/alert";
import { LinieComandaDTO, PlanificaLotRequest } from "@/models/comanda.models";
import { comandaWorkflowService } from "@/services/comandaWorkflowService";
import { ProblemDetail } from "@/models/problem-detail.models";
import { PackagePlus, RefreshCw } from "lucide-react";

export interface PlanificaLotModalProps {
  comandaId: string;
  linii: LinieComandaDTO[];
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess: () => void;
}

export function PlanificaLotModal({
  comandaId,
  linii,
  isOpen,
  onOpenChange,
  onSuccess,
}: PlanificaLotModalProps) {
  const [selectedMaterialIndex, setSelectedMaterialIndex] = useState<number>(0);
  const [codLot, setCodLot] = useState<string>("");
  const [cantitate, setCantitate] = useState<number>(1);
  const [unitate, setUnitate] = useState<string>("PCS");
  const [dataProductie, setDataProductie] = useState<string>("");
  const [dataExpirare, setDataExpirare] = useState<string>("");
  const [loading, setLoading] = useState<boolean>(false);
  const [errorProblem, setErrorProblem] = useState<ProblemDetail | null>(null);

  const generateLotCode = () => {
    const year = new Date().getFullYear();
    const randomSuffix = Math.floor(1000 + Math.random() * 9000);
    return `LOT-${year}-${randomSuffix}`;
  };

  useEffect(() => {
    if (isOpen) {
      setCodLot(generateLotCode());
      const today = new Date().toISOString().split("T")[0];
      setDataProductie(today);
      const nextYear = new Date(Date.now() + 365 * 86400000).toISOString().split("T")[0];
      setDataExpirare(nextYear);
      setErrorProblem(null);

      if (linii.length > 0) {
        setSelectedMaterialIndex(0);
        setCantitate(Number(linii[0].cantitate) || 1);
        setUnitate(linii[0].unitateMasura || "PCS");
      }
    }
  }, [isOpen, linii]);

  const handleMaterialChange = (index: number) => {
    setSelectedMaterialIndex(index);
    const selectedLine = linii[index];
    if (selectedLine) {
      setCantitate(Number(selectedLine.cantitate) || 1);
      setUnitate(selectedLine.unitateMasura || "PCS");
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!codLot.trim()) {
      setErrorProblem({
        title: "Missing Lot Code",
        detail: "Lot code is required.",
      } as ProblemDetail);
      return;
    }

    const selectedLine = linii[selectedMaterialIndex];
    const materialCod = selectedLine ? selectedLine.codMaterial : "MAT-GENERAL";

    if (cantitate <= 0) {
      setErrorProblem({
        title: "Invalid Quantity",
        detail: "Lot quantity must be strictly positive.",
      } as ProblemDetail);
      return;
    }

    setLoading(true);
    setErrorProblem(null);

    const payload: PlanificaLotRequest = {
      codLot: codLot.trim(),
      materialCod,
      cantitate: Number(cantitate),
      unitate: unitate.trim() || "PCS",
      dataProductie: dataProductie || null,
      dataExpirare: dataExpirare || null,
    };

    try {
      await comandaWorkflowService.planificaLot(comandaId, payload);
      onOpenChange(false);
      onSuccess();
    } catch (err) {
      setErrorProblem(err as ProblemDetail);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <PackagePlus className="h-4 w-4 text-[#002B5B] dark:text-sky-400" strokeWidth={1.5} />
            <span>Plan Production Lot</span>
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-3 py-1">
          {errorProblem && (
            <Alert variant="destructive" title={errorProblem.title || "Lot Planning Error"}>
              {errorProblem.detail || errorProblem.error || "Unable to save lot."}
            </Alert>
          )}

          <div className="space-y-1">
            <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-600 dark:text-zinc-400">
              Order Line SKU
            </label>
            {linii.length > 0 ? (
              <select
                aria-label="Order Line SKU"
                className="w-full text-xs h-8 rounded-[4px] border border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#111113] text-slate-900 dark:text-zinc-100 px-2.5 font-mono focus:outline-none focus:ring-1 focus:ring-[#002B5B]"
                value={selectedMaterialIndex}
                onChange={(e) => handleMaterialChange(Number(e.target.value))}
              >
                {linii.map((linie, idx) => (
                  <option key={idx} value={idx}>
                    {linie.codMaterial} — {linie.cantitate} {linie.unitateMasura}
                  </option>
                ))}
              </select>
            ) : (
              <Input value="MAT-GENERAL" disabled className="text-xs font-mono" />
            )}
          </div>

          <div className="space-y-1">
            <div className="flex items-center justify-between">
              <label className="text-[11px] font-semibold uppercase tracking-wider text-slate-600 dark:text-zinc-400">
                Lot Code
              </label>
              <button
                type="button"
                onClick={() => setCodLot(generateLotCode())}
                className="text-[11px] text-[#002B5B] dark:text-sky-400 hover:underline flex items-center gap-1 font-medium cursor-pointer"
              >
                <RefreshCw className="h-3 w-3" strokeWidth={1.5} />
                <span>Generate</span>
              </button>
            </div>
            <Input
              value={codLot}
              onChange={(e) => setCodLot(e.target.value)}
              placeholder="LOT-2026-4521"
              className="text-xs font-mono font-semibold"
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-600 dark:text-zinc-400">
                Quantity
              </label>
              <Input
                type="number"
                step="any"
                min="0.01"
                value={cantitate}
                onChange={(e) => setCantitate(Number(e.target.value))}
                required
              />
            </div>
            <div className="space-y-1">
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-600 dark:text-zinc-400">
                UoM
              </label>
              <Input
                value={unitate}
                onChange={(e) => setUnitate(e.target.value)}
                placeholder="PCS"
                className="font-mono"
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-600 dark:text-zinc-400">
                Production Date
              </label>
              <Input
                type="date"
                value={dataProductie}
                onChange={(e) => setDataProductie(e.target.value)}
              />
            </div>
            <div className="space-y-1">
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-600 dark:text-zinc-400">
                Expiration Date
              </label>
              <Input
                type="date"
                value={dataExpirare}
                onChange={(e) => setDataExpirare(e.target.value)}
              />
            </div>
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => onOpenChange(false)}
              disabled={loading}
            >
              Cancel
            </Button>
            <Button type="submit" size="sm" disabled={loading} className="gap-1.5">
              <PackagePlus className="h-3.5 w-3.5" strokeWidth={1.5} />
              <span>{loading ? "Saving..." : "Save Lot"}</span>
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
