import React, { useState } from "react";
import { useForm, useFieldArray } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { comandaService } from "@/services/comandaService";
import { furnizorService } from "@/services/furnizorService";
import { authService } from "@/services/authService";
import { creeazaComandaSchema, CreeazaComandaFormData } from "@/models/comanda.models";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Alert } from "@/components/ui/alert";
import { formatCurrency } from "@/lib/utils";
import { Plus, Trash2, ArrowLeft, CheckCircle2 } from "lucide-react";
import { ProblemDetail } from "@/models/problem-detail.models";
import { useTabManager } from "@/hooks/useTabManager";
import { useCurrency } from "@/context/CurrencyContext";
import { useUiStore } from "@/store/useUiStore";

const EMPTY_LINE = {
  materialCod: "",
  cantitate: 1,
  unitateMasura: "PCS",
  pretUnitar: 0,
  moneda: "RON",
};

export function ComandaCreateView() {
  const navigate = useNavigate();
  const { setHasUnsavedChanges } = useTabManager();
  const pushToast = useUiStore((s) => s.pushToast);
  const { reportingCurrency, supportedCurrencies, convertToReporting, convertBetween } =
    useCurrency();
  const [errorProblem, setErrorProblem] = useState<ProblemDetail | null>(null);
  const [defaultOrderNumber] = useState(
    () => `PO-${new Date().getFullYear()}-${String(Math.floor(1000 + Math.random() * 9000))}`
  );

  const { data: furnizori = [], isLoading: isLoadingFurnizori } = useQuery({
    queryKey: ["furnizori"],
    queryFn: () => furnizorService.getFurnizori(),
  });

  const currentUserBuyerId = authService.getCurrentUserId() || "";
  const firstApprovedSupplier = furnizori.find((f) => f.stare === "Aprobat") || furnizori[0];
  const defaultSupplierId = firstApprovedSupplier?.id || "";

  const {
    register,
    control,
    handleSubmit,
    watch,
    getValues,
    setValue,
    formState: { errors, isDirty },
  } = useForm<CreeazaComandaFormData>({
    resolver: zodResolver(creeazaComandaSchema),
    defaultValues: {
      numarComanda: defaultOrderNumber,
      furnizorId: defaultSupplierId,
      cumparatorId: currentUserBuyerId,
      dataLivrareCeruta: new Date(Date.now() + 14 * 86400000).toISOString().split("T")[0],
      depozit: "DEPOZIT-CENTRAL",
      linii: [EMPTY_LINE],
    },
  });

  React.useEffect(() => {
    setHasUnsavedChanges(isDirty);
    return () => setHasUnsavedChanges(false);
  }, [isDirty, setHasUnsavedChanges]);

  const handleNavigateBack = () => {
    if (isDirty) {
      if (!window.confirm("Discard unsaved purchase order draft?")) {
        return;
      }
    }
    navigate("/procurement/orders");
  };

  React.useEffect(() => {
    if (firstApprovedSupplier?.id && !getValues("furnizorId")) {
      setValue("furnizorId", firstApprovedSupplier.id);
    }
  }, [firstApprovedSupplier, setValue, getValues]);

  React.useEffect(() => {
    if (currentUserBuyerId && !getValues("cumparatorId")) {
      setValue("cumparatorId", currentUserBuyerId);
      return;
    }
    if (!currentUserBuyerId && !getValues("cumparatorId")) {
      void authService
        .getMe()
        .then((me) => {
          if (me?.id) {
            setValue("cumparatorId", me.id);
          }
        })
        .catch(() => {
          // Backend derives buyerId from JWT if omitted
        });
    }
  }, [currentUserBuyerId, setValue, getValues]);

  const { fields, append, remove } = useFieldArray({
    control,
    name: "linii",
  });

  const watchLinii = watch("linii") || [];
  const uniqueCurrencies = Array.from(
    new Set(watchLinii.map((l) => (l.moneda || "RON").trim().toUpperCase()))
  );
  const isMixedCurrency = uniqueCurrencies.length > 1;
  const displayCurrency = isMixedCurrency ? reportingCurrency : uniqueCurrencies[0] || "RON";

  const totalValoare = watchLinii.reduce((acc, l) => {
    const raw = (Number(l.cantitate) || 0) * (Number(l.pretUnitar) || 0);
    if (!isMixedCurrency) return acc + raw;
    const converted = convertToReporting(raw, l.moneda || "RON");
    return acc + (converted ?? raw);
  }, 0);

  const totalInRon = watchLinii.reduce((acc, l) => {
    const raw = (Number(l.cantitate) || 0) * (Number(l.pretUnitar) || 0);
    const inRon = convertBetween(raw, l.moneda || "RON", "RON");
    return acc + (inRon ?? raw);
  }, 0);

  const queryClient = useQueryClient();
  const createMutation = useMutation({
    mutationFn: (data: CreeazaComandaFormData) => comandaService.createComanda(data),
    onSuccess: (resp) => {
      queryClient.invalidateQueries({ queryKey: ["comenzi"] });
      pushToast({
        variant: "success",
        title: "Purchase Order Created",
        description: "Order submitted in Requested status.",
      });
      navigate(`/procurement/orders/${resp.comandaId}`);
    },
    onError: (err: ProblemDetail) => {
      setErrorProblem(err);
      pushToast({
        variant: "error",
        title: err?.title || "Order Creation Failed",
        description: err?.detail || err?.error || "Verify order fields and try again.",
      });
    },
  });

  const onSubmit = (data: CreeazaComandaFormData) => {
    setErrorProblem(null);
    createMutation.mutate(data);
  };

  const onInvalid = (formErrors: Record<string, any>) => {
    const fieldErrors: Record<string, string> = {};
    for (const [k, v] of Object.entries(formErrors)) {
      if (k === "linii" && Array.isArray(v)) {
        v.forEach((rowErr, idx) => {
          if (!rowErr) return;
          for (const [col, detail] of Object.entries(rowErr)) {
            const msg = (detail as { message?: string })?.message;
            if (msg) fieldErrors[`Line #${idx + 1} · ${col}`] = msg;
          }
        });
      } else if (v?.message) {
        fieldErrors[k] = v.message;
      }
    }
    setErrorProblem({
      title: "Please fix validation errors before submitting",
      detail: "One or more required fields are missing or invalid.",
      fieldErrors,
    } as ProblemDetail);
  };

  // Keyboard navigation across line-item grid cells (Enter moves forward or appends row)
  const handleCellKeyDown = (
    e: React.KeyboardEvent<HTMLInputElement | HTMLSelectElement>,
    isLastCol: boolean,
    isLastRow: boolean
  ) => {
    if (e.key === "Enter") {
      e.preventDefault();
      if (isLastCol && isLastRow) {
        append(EMPTY_LINE);
        return;
      }
      const form = e.currentTarget.form;
      if (!form) return;
      const inputs = Array.from(
        form.querySelectorAll<HTMLElement>(
          "input:not([readonly]):not([disabled]), select:not([disabled])"
        )
      );
      const currentIdx = inputs.indexOf(e.currentTarget);
      if (currentIdx >= 0 && currentIdx < inputs.length - 1) {
        inputs[currentIdx + 1].focus();
      }
    }
  };

  return (
    <div className="space-y-3 max-w-6xl mx-auto">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <Button variant="outline" size="sm" onClick={handleNavigateBack} className="gap-1">
            <ArrowLeft className="h-3.5 w-3.5" strokeWidth={1.5} />
            <span>Back</span>
          </Button>
          <div>
            <h1 className="text-base font-semibold tracking-tight text-slate-900 dark:text-zinc-100">
              Create Purchase Order
            </h1>
            <p className="text-xs text-slate-500 dark:text-zinc-400">
              P2P Step 1 • Tab/Enter to navigate line-item grid
            </p>
          </div>
        </div>
      </div>

      {errorProblem && (
        <Alert variant="destructive" title={errorProblem.title || "Order Creation Error"}>
          {errorProblem.detail || errorProblem.error || "Verify order header and line-item values."}
          {errorProblem.fieldErrors && (
            <ul className="list-disc list-inside mt-1.5 text-xs space-y-0.5">
              {Object.entries(errorProblem.fieldErrors).map(([field, msg]) => (
                <li key={field}>
                  <strong className="font-mono">{field}:</strong> {msg}
                </li>
              ))}
            </ul>
          )}
        </Alert>
      )}

      <form onSubmit={handleSubmit(onSubmit, onInvalid)} className="space-y-3">
        {/* Master Header Grid (12-column dense layout) */}
        <div className="bg-white dark:bg-[#111113] border border-slate-200 dark:border-zinc-800 rounded-[4px] p-3 space-y-3">
          <div className="border-b border-slate-200 dark:border-zinc-800 pb-2">
            <h2 className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-zinc-400">
              Order Header (Master Data)
            </h2>
          </div>

          <div className="grid grid-cols-12 gap-3">
            <div className="col-span-12 sm:col-span-4 lg:col-span-3">
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-600 dark:text-zinc-400 mb-1">
                Purchase Order #
              </label>
              <Input
                {...register("numarComanda")}
                placeholder="e.g. PO-2026-0001"
                className="font-mono text-xs"
                error={errors.numarComanda?.message}
              />
            </div>

            <div className="col-span-12 sm:col-span-8 lg:col-span-5">
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-600 dark:text-zinc-400 mb-1">
                Vendor (AVL)
              </label>
              {isLoadingFurnizori ? (
                <div className="h-8 w-full rounded-[4px] border border-slate-200 dark:border-zinc-800 bg-slate-100 dark:bg-zinc-800 animate-pulse px-2.5 py-1.5 text-xs text-slate-400">
                  Loading suppliers...
                </div>
              ) : (
                <select
                  {...register("furnizorId")}
                  className="flex h-8 w-full rounded-[4px] border border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#111113] text-slate-900 dark:text-zinc-100 px-2.5 py-1 text-xs focus:outline-none focus:ring-1 focus:ring-[#002B5B]"
                >
                  {furnizori.map((f) => {
                    const isApproved = f.stare === "Aprobat";
                    return (
                      <option key={f.id} value={f.id} disabled={!isApproved}>
                        {f.denumire} ({f.cui}) —{" "}
                        {isApproved ? "Approved (AVL)" : `${f.stare} (Requires Qualification)`}
                      </option>
                    );
                  })}
                  {furnizori.length === 0 && (
                    <option value="" disabled>
                      No registered vendors found
                    </option>
                  )}
                </select>
              )}
              {errors.furnizorId && (
                <p className="text-[11px] text-rose-600 dark:text-rose-400 mt-1">
                  {errors.furnizorId.message}
                </p>
              )}
            </div>

            <div className="col-span-12 sm:col-span-6 lg:col-span-4">
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-600 dark:text-zinc-400 mb-1">
                Requested Delivery Date
              </label>
              <Input
                type="date"
                {...register("dataLivrareCeruta")}
                error={errors.dataLivrareCeruta?.message}
              />
            </div>

            <div className="col-span-12 sm:col-span-8">
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-600 dark:text-zinc-400 mb-1">
                Receiving Warehouse
              </label>
              <Input
                {...register("depozit")}
                placeholder="Enter destination warehouse"
                error={errors.depozit?.message}
              />
            </div>

            <div className="col-span-12 sm:col-span-4">
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-600 dark:text-zinc-400 mb-1">
                Buyer UUID
              </label>
              <Input
                {...register("cumparatorId")}
                readOnly
                placeholder="Auto-assigned from JWT session"
                error={errors.cumparatorId?.message}
                className="bg-[#F8FAFC] dark:bg-[#18181B] text-slate-500 dark:text-zinc-400 font-mono text-xs"
              />
            </div>
          </div>
        </div>

        {/* Detail Card: Keyboard-Navigable Line-Item Grid */}
        <div className="bg-white dark:bg-[#111113] border border-slate-200 dark:border-zinc-800 rounded-[4px] overflow-hidden">
          <div className="flex items-center justify-between px-3 py-2 border-b border-slate-200 dark:border-zinc-800 bg-[#F8FAFC] dark:bg-[#18181B]">
            <div>
              <h2 className="text-[11px] font-semibold uppercase tracking-wider text-slate-600 dark:text-zinc-300">
                Line Items ({fields.length})
              </h2>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => append(EMPTY_LINE)}
              className="gap-1 h-7 text-xs"
            >
              <Plus className="h-3.5 w-3.5" strokeWidth={1.5} />
              <span>Add Line</span>
            </Button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-xs tabular-nums border-collapse">
              <thead className="bg-[#F1F5F9] dark:bg-[#18181B] text-slate-500 dark:text-zinc-400 text-[11px] uppercase tracking-wider text-left border-b border-slate-200 dark:border-zinc-800">
                <tr>
                  <th className="px-2.5 py-1.5 w-8">#</th>
                  <th className="px-2.5 py-1.5 min-w-[150px]">Material SKU</th>
                  <th className="px-2.5 py-1.5 w-28 text-right">Quantity</th>
                  <th className="px-2.5 py-1.5 w-20">UoM</th>
                  <th className="px-2.5 py-1.5 w-32 text-right">Unit Price</th>
                  <th className="px-2.5 py-1.5 w-20">CCY</th>
                  <th className="px-2.5 py-1.5 w-32 text-right">Line Subtotal</th>
                  <th className="px-2.5 py-1.5 w-10"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-zinc-800">
                {fields.map((field, idx) => {
                  const qty = Number(watchLinii[idx]?.cantitate) || 0;
                  const price = Number(watchLinii[idx]?.pretUnitar) || 0;
                  const subtotal = qty * price;
                  const isLastRow = idx === fields.length - 1;

                  return (
                    <tr key={field.id} className="hover:bg-[#F8FAFC] dark:hover:bg-[#18181B]">
                      <td className="px-2.5 py-1.5 font-mono text-slate-400 dark:text-zinc-500">
                        {idx + 1}
                      </td>
                      <td className="px-2 py-1">
                        <Input
                          {...register(`linii.${idx}.materialCod` as const)}
                          onKeyDown={(e) => handleCellKeyDown(e, false, isLastRow)}
                          className="h-7 text-xs font-mono"
                          placeholder="e.g. MAT-1001"
                          error={errors.linii?.[idx]?.materialCod?.message}
                        />
                      </td>
                      <td className="px-2 py-1">
                        <Input
                          type="number"
                          step="any"
                          {...register(`linii.${idx}.cantitate` as const, { valueAsNumber: true })}
                          onKeyDown={(e) => handleCellKeyDown(e, false, isLastRow)}
                          className="h-7 text-xs text-right"
                          error={errors.linii?.[idx]?.cantitate?.message}
                        />
                      </td>
                      <td className="px-2 py-1">
                        <Input
                          {...register(`linii.${idx}.unitateMasura` as const)}
                          onKeyDown={(e) => handleCellKeyDown(e, false, isLastRow)}
                          className="h-7 text-xs font-mono"
                          placeholder="PCS"
                          error={errors.linii?.[idx]?.unitateMasura?.message}
                        />
                      </td>
                      <td className="px-2 py-1">
                        <Input
                          type="number"
                          step="any"
                          {...register(`linii.${idx}.pretUnitar` as const, { valueAsNumber: true })}
                          onKeyDown={(e) => handleCellKeyDown(e, false, isLastRow)}
                          className="h-7 text-xs text-right"
                          error={errors.linii?.[idx]?.pretUnitar?.message}
                        />
                      </td>
                      <td className="px-2 py-1">
                        <select
                          {...register(`linii.${idx}.moneda` as const)}
                          onKeyDown={(e) => handleCellKeyDown(e, true, isLastRow)}
                          className="flex h-7 w-full rounded-[4px] border border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#111113] text-slate-900 dark:text-zinc-100 px-1.5 text-xs font-mono uppercase"
                        >
                          {supportedCurrencies.slice(0, 8).map((code) => (
                            <option key={code} value={code}>
                              {code}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="px-2.5 py-1.5 text-right font-semibold text-slate-900 dark:text-zinc-100">
                        {formatCurrency(subtotal, watchLinii[idx]?.moneda || "RON")}
                      </td>
                      <td className="px-2 py-1 text-center">
                        {fields.length > 1 && (
                          <button
                            type="button"
                            onClick={() => remove(idx)}
                            className="text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 p-1 cursor-pointer"
                            title="Remove line"
                          >
                            <Trash2 className="h-3.5 w-3.5" strokeWidth={1.5} />
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Real-Time Totals Footer */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 px-3 py-2.5 bg-[#F8FAFC] dark:bg-[#18181B] border-t border-slate-200 dark:border-zinc-800 text-xs">
            <span className="text-[11px] font-mono text-slate-500 dark:text-zinc-400">
              {totalInRon > 50000
                ? "Approval Authority: System Administrator (> 50,000 RON FX equiv.)"
                : "Approval Authority: Procurement Officer or Admin (<= 50,000 RON FX equiv.)"}
            </span>
            <div className="flex items-baseline gap-3">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-zinc-400">
                {isMixedCurrency
                  ? `Estimated Total (${reportingCurrency} FX):`
                  : "Estimated Total:"}
              </span>
              <span className="text-base font-bold text-slate-900 dark:text-zinc-100 tabular-nums">
                {formatCurrency(totalValoare, displayCurrency)}
              </span>
            </div>
          </div>
        </div>

        <div className="flex justify-end gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => navigate("/procurement/orders")}
          >
            Cancel
          </Button>
          <Button
            type="submit"
            size="sm"
            disabled={createMutation.isPending || furnizori.length === 0}
            className="gap-1.5"
          >
            <CheckCircle2 className="h-3.5 w-3.5" strokeWidth={1.5} />
            <span>{createMutation.isPending ? "Submitting..." : "Submit Purchase Order"}</span>
          </Button>
        </div>
      </form>
    </div>
  );
}
