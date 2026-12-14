import React from "react";
import { Badge } from "@/components/ui/badge";
import {
  InfoBadgePopover,
  EnterpriseBadgeVariant,
} from "@/components/ui/info-badge-popover";
import { useMetadataDictionary } from "@/hooks/useMetadataDictionary";

const FALLBACK_STATUS_LABELS: Record<string, string> = {
  Solicitat: "Requested",
  Aprobat: "Approved",
  Confirmat: "Confirmed",
  Expediat: "Shipped",
  InTranzit: "In Transit",
  Receptionat: "Received",
  ReceptionatPartial: "Partially Received",
  Inchis: "Closed",
  Refuzat: "Rejected",
  Anulat: "Cancelled",
  Inregistrata: "Registered",
  Inregistrat: "Registered",
  Reconciliat: "Reconciled",
  Reconciliata: "Reconciled",
  Blocata: "Blocked",
  BlocataDiscrepante: "Blocked (Discrepancy)",
  Contestata: "Disputed",
  AprobataLaPlata: "Approved for Payment",
  PartialPlatita: "Partially Paid",
  Platita: "Paid",
  Anulata: "Cancelled",
  Contabilizat: "Posted to GL",
  Stornat: "Reversed",
  Generat: "Generated",
  InReconciliere: "Reconciling",
  CuDiscrepante: "With Discrepancies",
  Creat: "Created",
  InAprobare: "Pending Approval",
  Transmis: "Sent to Bank",
  TransmisLaBanca: "Sent to Bank",
  Executat: "Executed",
  RespinsDeBanca: "Bank Rejected",
  Respins: "Rejected",
  Candidat: "Candidate",
  InEvaluare: "In Evaluation",
  Calificat: "Qualified",
  InInspectie: "In Inspection",
  InAsteptare: "Pending",
  InReanaliza: "Under Review",
  InReinspectie: "Re-Inspection",
  Conditionat: "Conditional",
  Conform: "Conforming",
  Conforma: "Conforming",
  Neconform: "Non-Conforming",
  Neconforma: "Non-Conforming",
  Acceptat: "Accepted",
  Admis: "Approved",
  Blocat: "Blocked",
  Suspendat: "Suspended",
  Escaladat: "Escalated",
  Deschis: "Open",
  InAnaliza: "Root Cause Analysis",
  InAnalizaCauzei: "Root Cause Analysis",
  ActiuniStabilite: "CAPA In Progress",
  ActiuneCorectivaInCurs: "CAPA In Progress",
  Verificat: "Verified",
  InVerificare: "In Verification",
  INCHIS: "Closed",
  DESCHIS: "Open",
};

export function getStatusLabel(status: string | undefined | null): string {
  if (!status) return "—";
  return FALLBACK_STATUS_LABELS[status] ?? status;
}

function resolveFallbackVariant(status: string): EnterpriseBadgeVariant {
  switch (status) {
    case "Aprobat":
    case "Calificat":
    case "AprobataLaPlata":
    case "Reconciliat":
    case "Reconciliata":
    case "Contabilizat":
    case "Transmis":
    case "Executat":
    case "Conform":
    case "Conforma":
    case "Acceptat":
    case "Admis":
    case "Platita":
    case "Verificat":
    case "EliberatInStoc":
      return "success";

    case "Solicitat":
    case "Candidat":
    case "Inregistrata":
    case "Inregistrat":
    case "Generat":
    case "Creat":
    case "InAprobare":
    case "InEvaluare":
    case "InInspectie":
    case "InAsteptare":
    case "InReanaliza":
    case "InReinspectie":
    case "InCarantina":
    case "Conditionat":
    case "Deschis":
    case "DESCHIS":
    case "InAnaliza":
    case "InAnalizaCauzei":
    case "Programata":
      return "warning";

    case "Expediat":
    case "InTranzit":
    case "Confirmat":
    case "Receptionat":
    case "ReceptionatPartial":
    case "PartialPlatita":
    case "InReconciliere":
    case "TransmisLaBanca":
    case "ActiuniStabilite":
    case "ActiuneCorectivaInCurs":
    case "InVerificare":
    case "InspectorAlocat":
    case "InDesfasurare":
    case "SositInDepozit":
    case "Scutit":
      return "info";

    case "Inchis":
    case "Inchisa":
    case "INCHIS":
    case "Planificat":
    case "Returnat":
      return "secondary";

    case "Refuzat":
    case "Anulat":
    case "Anulata":
    case "Blocata":
    case "BlocataDiscrepante":
    case "CuDiscrepante":
    case "Stornat":
    case "Contestata":
    case "Respins":
    case "RespinsDeBanca":
    case "Neconform":
    case "Neconforma":
    case "Blocat":
    case "Suspendat":
    case "Escaladat":
      return "destructive";

    default:
      return "outline";
  }
}

export interface StatusBadgeProps {
  status: string | undefined | null;
  hideInfo?: boolean;
  className?: string;
}

export function StatusBadge({
  status,
  hideInfo = false,
  className,
}: StatusBadgeProps) {
  const { getStatusMeta } = useMetadataDictionary();

  if (!status) {
    return <Badge variant="secondary">—</Badge>;
  }

  const meta = getStatusMeta(status);
  const label = meta?.label ?? getStatusLabel(status);
  const variant: EnterpriseBadgeVariant =
    (meta?.severity as EnterpriseBadgeVariant | undefined) ??
    resolveFallbackVariant(status);

  return (
    <InfoBadgePopover
      label={label}
      variant={variant}
      title={meta?.label ?? label}
      category={meta?.category}
      description={meta?.description}
      actionHint={meta?.nextAction}
      immutable={meta?.immutable}
      allowedTransitions={meta?.allowedTransitions}
      code={meta?.code ?? status}
      hideInfo={hideInfo}
      className={className}
    />
  );
}
