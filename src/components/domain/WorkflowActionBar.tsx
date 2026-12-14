import React, { useState } from "react";
import { Button } from "@/components/ui/button";
import { authService } from "@/services/authService";
import { comandaWorkflowService } from "@/services/comandaWorkflowService";
import { canPerformAction, isAdminRole, normalizeRole } from "@/lib/rbac";
import {
  Check,
  CheckCircle2,
  XCircle,
  Truck,
  PackageCheck,
  Archive,
  PackagePlus,
  RotateCcw,
  Ban,
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Alert } from "@/components/ui/alert";
import { ProblemDetail } from "@/models/problem-detail.models";
import { useUiStore } from "@/store/useUiStore";
import { broadcastTabSyncEvent } from "@/context/TabContext";

export interface WorkflowActionBarProps {
  comandaId: string;
  stareComanda: string;
  valoareTotala: number;
  loturiIds?: string[];
  onOpenPlanificaLot?: () => void;
  onActionSuccess: () => void;
}

export function WorkflowActionBar({
  comandaId,
  stareComanda,
  valoareTotala,
  loturiIds = [],
  onOpenPlanificaLot,
  onActionSuccess,
}: WorkflowActionBarProps) {
  const currentRole = authService.getCurrentRole();
  const normalizedRole = normalizeRole(currentRole);
  const pushToast = useUiStore((s) => s.pushToast);
  const [loading, setLoading] = useState(false);
  const [errorProblem, setErrorProblem] = useState<ProblemDetail | null>(null);

  const [confirmModalOpen, setConfirmModalOpen] = useState(false);
  const [promotedDate, setPromotedDate] = useState(new Date().toISOString().split("T")[0]);

  const [shipModalOpen, setShipModalOpen] = useState(false);
  const [transportator, setTransportator] = useState("");
  const [awb, setAwb] = useState("");

  const [receiveModalOpen, setReceiveModalOpen] = useState(false);
  const [receiveQty, setReceiveQty] = useState<number>(1);

  const canApprove =
    stareComanda === "Solicitat" &&
    (isAdminRole(currentRole) ||
      (normalizedRole === "ROLE_PROCUREMENT" && valoareTotala <= 50000));
  const canReject = stareComanda === "Solicitat" && canPerformAction(currentRole, "po:reject");
  const canReturnToDraft =
    stareComanda === "Aprobat" && canPerformAction(currentRole, "po:confirm_supplier");
  const canConfirm = stareComanda === "Aprobat" && canPerformAction(currentRole, "po:confirm_supplier");
  const canShip =
    ["Confirmat", "InTranzit", "ReceptionatPartial"].includes(stareComanda) &&
    canPerformAction(currentRole, "po:deliver");
  const canReceive =
    ["InTranzit", "ReceptionatPartial", "Expediat"].includes(stareComanda) &&
    canPerformAction(currentRole, "po:receive");
  const canPlanLot =
    ["Confirmat", "InTranzit", "ReceptionatPartial"].includes(stareComanda) &&
    !!onOpenPlanificaLot &&
    canPerformAction(currentRole, "po:plan_lot");
  const canClose =
    ["Receptionat", "ReceptionatPartial"].includes(stareComanda) &&
    (canPerformAction(currentRole, "po:cancel") || canPerformAction(currentRole, "po:receive"));
  const canCancel =
    !["Receptionat", "Inchis", "Refuzat", "Anulat"].includes(stareComanda) &&
    canPerformAction(currentRole, "po:cancel");

  const isTerminal = ["Inchis", "Refuzat", "Anulat"].includes(stareComanda);
  const hasAnyAction =
    canApprove ||
    canReject ||
    canReturnToDraft ||
    canConfirm ||
    canShip ||
    canReceive ||
    canPlanLot ||
    canClose ||
    canCancel;

  if (!hasAnyAction && !isTerminal) {
    return null;
  }

  const handleApprove = async () => {
    setLoading(true);
    setErrorProblem(null);
    try {
      await comandaWorkflowService.aproba(comandaId);
      broadcastTabSyncEvent("ORDER_UPDATED", { comandaId, action: "aproba" });
      pushToast({
        variant: "success",
        title: "Purchase Order Approved",
        description: "Workflow state transitioned to Aprobat.",
      });
      onActionSuccess();
    } catch (err) {
      setErrorProblem(err as ProblemDetail);
    } finally {
      setLoading(false);
    }
  };

  const handleConfirm = async () => {
    setLoading(true);
    setErrorProblem(null);
    try {
      await comandaWorkflowService.confirma(comandaId, promotedDate);
      broadcastTabSyncEvent("ORDER_UPDATED", { comandaId, action: "confirma" });
      setConfirmModalOpen(false);
      pushToast({
        variant: "success",
        title: "Supplier Confirmation Recorded",
        description: `Promised delivery date set to ${promotedDate}.`,
      });
      onActionSuccess();
    } catch (err) {
      setErrorProblem(err as ProblemDetail);
    } finally {
      setLoading(false);
    }
  };

  const handleShip = async () => {
    if (!transportator.trim() || !awb.trim()) {
      setErrorProblem({
        title: "Incomplete Shipment Details",
        detail: "Please provide both Carrier name and AWB tracking number.",
      } as ProblemDetail);
      return;
    }
    setLoading(true);
    setErrorProblem(null);
    try {
      await comandaWorkflowService.inregistreazaExpediere(comandaId, {
        transportator: transportator.trim(),
        awb: awb.trim(),
        loturiIds,
      });
      broadcastTabSyncEvent("ORDER_UPDATED", { comandaId, action: "expediere" });
      setShipModalOpen(false);
      pushToast({
        variant: "success",
        title: "Shipment Dispatched",
        description: `${transportator.trim()} · AWB #${awb.trim()}`,
      });
      setTransportator("");
      setAwb("");
      onActionSuccess();
    } catch (err) {
      setErrorProblem(err as ProblemDetail);
    } finally {
      setLoading(false);
    }
  };

  const handleReceive = async () => {
    if (!loturiIds || loturiIds.length === 0) {
      setErrorProblem({
        title: "Missing Physical Lot",
        detail: "Plan at least one physical lot before registering warehouse receipt.",
      } as ProblemDetail);
      return;
    }
    setLoading(true);
    setErrorProblem(null);
    try {
      await comandaWorkflowService.inregistreazaReceptie(comandaId, {
        lotId: loturiIds[0],
        cantitate: receiveQty,
        unitate: "PCS",
      });
      setReceiveModalOpen(false);
      pushToast({
        variant: "success",
        title: "Warehouse Receipt Registered",
        description: `Received ${receiveQty} PCS into inventory.`,
      });
      onActionSuccess();
    } catch (err) {
      setErrorProblem(err as ProblemDetail);
    } finally {
      setLoading(false);
    }
  };

  const handleClose = async () => {
    if (!window.confirm("Close this purchase order permanently? This transition is irreversible.")) {
      return;
    }
    setLoading(true);
    setErrorProblem(null);
    try {
      await comandaWorkflowService.inchide(comandaId);
      broadcastTabSyncEvent("ORDER_UPDATED", { comandaId, action: "inchide" });
      pushToast({
        variant: "info",
        title: "Purchase Order Closed",
        description: "Order archived in terminal state Inchis.",
      });
      onActionSuccess();
    } catch (err) {
      setErrorProblem(err as ProblemDetail);
    } finally {
      setLoading(false);
    }
  };

  const handleReject = async () => {
    if (!window.confirm("Reject this purchase order? This transition cannot be undone.")) {
      return;
    }
    setLoading(true);
    setErrorProblem(null);
    try {
      await comandaWorkflowService.refuza(comandaId);
      pushToast({
        variant: "info",
        title: "Purchase Order Rejected",
        description: "Order transitioned to terminal state Refuzat.",
      });
      onActionSuccess();
    } catch (err) {
      setErrorProblem(err as ProblemDetail);
    } finally {
      setLoading(false);
    }
  };

  const handleReturnToDraft = async () => {
    const motiv = window.prompt(
      "Return approved PO to Requested (Draft) for revision? Enter reason:",
      "Adjustment required before vendor dispatch"
    );
    if (motiv === null) return;
    setLoading(true);
    setErrorProblem(null);
    try {
      await comandaWorkflowService.returneazaLaDraft(comandaId, motiv.trim() || undefined);
      broadcastTabSyncEvent("ORDER_UPDATED", { comandaId, action: "return_draft" });
      pushToast({
        variant: "info",
        title: "PO Returned to Draft",
        description: "Order moved back to Requested for editing and re-approval.",
      });
      onActionSuccess();
    } catch (err) {
      setErrorProblem(err as ProblemDetail);
    } finally {
      setLoading(false);
    }
  };

  const handleCancelOrder = async () => {
    const motiv = window.prompt(
      "Cancel this purchase order? Unreceived lots will be cancelled. Enter reason:",
      "Cancelled by procurement"
    );
    if (motiv === null) return;
    setLoading(true);
    setErrorProblem(null);
    try {
      await comandaWorkflowService.anuleaza(comandaId, motiv.trim() || undefined);
      broadcastTabSyncEvent("ORDER_UPDATED", { comandaId, action: "anulare" });
      pushToast({
        variant: "info",
        title: "Purchase Order Cancelled",
        description: "Order transitioned to terminal state Anulat.",
      });
      onActionSuccess();
    } catch (err) {
      setErrorProblem(err as ProblemDetail);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-2">
      {errorProblem && (
        <Alert variant="destructive" title={errorProblem.title || "Workflow Transition Error"}>
          {errorProblem.detail || errorProblem.error || "State policy rejected this transition."}
        </Alert>
      )}

      <div className="flex flex-wrap items-center gap-2 px-3 py-2 bg-white dark:bg-[#111113] border border-slate-200 dark:border-zinc-800 rounded-[4px]">
        <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-zinc-400 mr-1">
          Workflow:
        </span>

        {canApprove && (
          <Button
            size="sm"
            variant="default"
            disabled={loading}
            onClick={handleApprove}
            className="gap-1.5"
          >
            <CheckCircle2 className="h-3.5 w-3.5" strokeWidth={1.5} />
            <span>Approve Order</span>
          </Button>
        )}

        {canReject && (
          <Button
            size="sm"
            variant="destructive"
            disabled={loading}
            onClick={handleReject}
            className="gap-1.5"
          >
            <XCircle className="h-3.5 w-3.5" strokeWidth={1.5} />
            <span>Reject</span>
          </Button>
        )}

        {canConfirm && (
          <Button
            size="sm"
            variant="default"
            disabled={loading}
            onClick={() => setConfirmModalOpen(true)}
            className="gap-1.5"
          >
            <Check className="h-3.5 w-3.5" strokeWidth={1.5} />
            <span>Confirm Vendor Commitment</span>
          </Button>
        )}

        {canReturnToDraft && (
          <Button
            size="sm"
            variant="outline"
            disabled={loading}
            onClick={handleReturnToDraft}
            className="gap-1.5"
          >
            <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.5} />
            <span>Return to Draft</span>
          </Button>
        )}

        {canShip && (
          <Button
            size="sm"
            variant="outline"
            disabled={loading}
            onClick={() => setShipModalOpen(true)}
            className="gap-1.5"
          >
            <Truck className="h-3.5 w-3.5" strokeWidth={1.5} />
            <span>Register Shipment (AWB)</span>
          </Button>
        )}

        {canReceive && (
          <Button
            size="sm"
            variant="default"
            disabled={loading}
            onClick={() => setReceiveModalOpen(true)}
            className="gap-1.5"
          >
            <PackageCheck className="h-3.5 w-3.5" strokeWidth={1.5} />
            <span>Record Goods Receipt</span>
          </Button>
        )}

        {canPlanLot && (
          <Button
            size="sm"
            variant="outline"
            disabled={loading}
            onClick={onOpenPlanificaLot}
            className="gap-1.5"
          >
            <PackagePlus className="h-3.5 w-3.5" strokeWidth={1.5} />
            <span>Plan Lot</span>
          </Button>
        )}

        {canClose && (
          <Button
            size="sm"
            variant="secondary"
            disabled={loading}
            onClick={handleClose}
            className="gap-1.5"
          >
            <Archive className="h-3.5 w-3.5" strokeWidth={1.5} />
            <span>
              {stareComanda === "ReceptionatPartial" ? "Close Short" : "Close Order"}
            </span>
          </Button>
        )}

        {canCancel && (
          <Button
            size="sm"
            variant="outline"
            disabled={loading}
            onClick={handleCancelOrder}
            className="gap-1.5 text-rose-700 border-rose-200 hover:bg-rose-50 dark:text-rose-400 dark:border-rose-500/30 dark:hover:bg-rose-500/10"
          >
            <Ban className="h-3.5 w-3.5" strokeWidth={1.5} />
            <span>Cancel Order</span>
          </Button>
        )}

        {stareComanda === "Inchis" && (
          <span className="text-xs text-slate-500 dark:text-zinc-400">
            Order closed and archived.
          </span>
        )}

        {stareComanda === "Refuzat" && (
          <span className="text-xs text-rose-700 dark:text-rose-400 font-medium">
            Order rejected (terminal state).
          </span>
        )}

        {stareComanda === "Anulat" && (
          <span className="text-xs text-slate-500 dark:text-zinc-400 font-medium">
            Order cancelled (terminal state).
          </span>
        )}
      </div>

      {/* Confirmation Dialog */}
      <Dialog open={confirmModalOpen} onOpenChange={setConfirmModalOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Vendor Delivery Commitment</DialogTitle>
          </DialogHeader>
          <div className="space-y-2 py-1">
            <label className="text-[11px] font-semibold uppercase tracking-wider text-slate-600 dark:text-zinc-400">
              Promised Delivery Date
            </label>
            <Input
              type="date"
              value={promotedDate}
              onChange={(e) => setPromotedDate(e.target.value)}
            />
          </div>
          <DialogFooter>
            <Button variant="outline" size="sm" onClick={() => setConfirmModalOpen(false)}>
              Cancel
            </Button>
            <Button size="sm" onClick={handleConfirm} disabled={loading}>
              Confirm Order
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Shipment Dialog */}
      <Dialog open={shipModalOpen} onOpenChange={setShipModalOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Register Shipment Dispatch</DialogTitle>
          </DialogHeader>
          <div className="space-y-3 py-1">
            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-600 dark:text-zinc-400 mb-1">
                Carrier
              </label>
              <Input
                value={transportator}
                onChange={(e) => setTransportator(e.target.value)}
                placeholder="Enter carrier name"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-600 dark:text-zinc-400 mb-1">
                AWB Number
              </label>
              <Input
                value={awb}
                onChange={(e) => setAwb(e.target.value)}
                placeholder="Enter AWB tracking number"
                className="font-mono text-xs"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" size="sm" onClick={() => setShipModalOpen(false)}>
              Cancel
            </Button>
            <Button size="sm" onClick={handleShip} disabled={loading}>
              Save Shipment
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Reception Dialog */}
      <Dialog open={receiveModalOpen} onOpenChange={setReceiveModalOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Warehouse Goods Receipt</DialogTitle>
          </DialogHeader>
          <div className="space-y-3 py-1">
            <p className="text-xs text-slate-500 dark:text-zinc-400">
              Recording receipt triggers automatic Goods Receipt Note (NIR) generation.
            </p>
            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-600 dark:text-zinc-400 mb-1">
                Received Quantity
              </label>
              <Input
                type="number"
                min={1}
                value={receiveQty}
                onChange={(e) => setReceiveQty(Number(e.target.value))}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" size="sm" onClick={() => setReceiveModalOpen(false)}>
              Cancel
            </Button>
            <Button size="sm" onClick={handleReceive} disabled={loading}>
              Confirm Receipt & Issue NIR
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
