import { ComandaDetaliiDTO } from "./comanda.models";
import { formatDate } from "@/lib/utils";

export interface ShipmentStepItem {
  id: 1 | 2 | 3 | 4;
  title: string;
  time: string;
  state: "done" | "active" | "pending";
}

export interface ShipmentTimelineData {
  awbNumber: string;
  carrier: string;
  orderNumber: string;
  supplierName: string;
  routeOrigin: string;
  routeDestination: string;
  etaLabel: string;
  etaValue: string;
  etaColor?: string;
  activeStep: 1 | 2 | 3 | 4;
  isAllCompleted: boolean;
  isTerminalBlocked?: boolean;
  terminalReason?: string;
  steps: ShipmentStepItem[];
  hasExpediereRecord: boolean;
  expedieriCount: number;
}

/**
 * Pure and deterministic domain mapper that translates real order data,
 * shipment records, and supplier attributes into the AWB Delivery Stepper model.
 */
export function mapComandaToExpediereTimeline(
  comanda: ComandaDetaliiDTO,
  selectedExpediereIndex: number = 0,
  supplierName?: string,
  supplierCity?: string
): ShipmentTimelineData {
  const expedieri = comanda.expedieri || [];
  const hasExpediere = expedieri.length > 0;
  const currentExpediere = hasExpediere
    ? expedieri[Math.min(selectedExpediereIndex, expedieri.length - 1)]
    : null;

  const awbNumber = currentExpediere?.nrAwb || (hasExpediere ? expedieri[0].nrAwb : "");
  const carrier =
    currentExpediere?.transportator ||
    (hasExpediere ? expedieri[0].transportator : "Unassigned Carrier");
  const orderNumber = comanda.numarComanda || `PO-${comanda.id.slice(0, 8)}`;
  const supplier = supplierName || comanda.furnizorDenumire || "Approved Vendor (AVL)";
  const city = supplierCity || comanda.furnizorLocalitate || undefined;

  const routeOrigin = city ? `${city} Hub` : supplier ? `${supplier} Facility` : "Vendor Origin";
  const routeDestination = comanda.depozit || "Central Warehouse";

  const stare = comanda.stareComanda;
  const isTerminalBlocked = stare === "Anulat" || stare === "Refuzat";
  const terminalReason = isTerminalBlocked
    ? `Order was marked as ${stare === "Anulat" ? "Cancelled" : "Rejected"}. Delivery and AWB tracking have been halted.`
    : undefined;

  let activeStep: 1 | 2 | 3 | 4 = 1;
  let isAllCompleted = false;
  let etaLabel = "Estimated Delivery";
  let etaValue = "Pending";
  let etaColor: string | undefined = undefined;

  const step1Time = comanda.dataComanda ? formatDate(comanda.dataComanda) : "Date not recorded";
  const step2Time = currentExpediere?.dataExpediere
    ? formatDate(currentExpediere.dataExpediere)
    : comanda.dataLivrarePromisa
      ? `Promised: ${formatDate(comanda.dataLivrarePromisa)}`
      : "In preparation";

  const step1Title = "Order Received";
  const step2Title = "WMS & AWB Preparation";
  const step3Title = "In Transit (Carrier)";
  const step4Title = "Delivered to Destination";

  const steps: ShipmentStepItem[] = [
    { id: 1, title: step1Title, time: "Pending", state: "pending" },
    { id: 2, title: step2Title, time: "Pending", state: "pending" },
    { id: 3, title: step3Title, time: "Pending", state: "pending" },
    { id: 4, title: step4Title, time: "Pending", state: "pending" },
  ];

  if (stare === "Receptionat" || stare === "Inchis") {
    activeStep = 4;
    isAllCompleted = true;
    etaLabel = "Delivery Completed";
    etaValue = `Confirmed • ${comanda.dataLivrarePromisa ? formatDate(comanda.dataLivrarePromisa) : "Received"}`;
    etaColor = "#0d9488";

    steps[0] = { id: 1, title: step1Title, time: step1Time, state: "done" };
    steps[1] = { id: 2, title: step2Title, time: step2Time, state: "done" };
    steps[2] = { id: 3, title: step3Title, time: `Delivered by ${carrier}`, state: "done" };
    steps[3] = {
      id: 4,
      title: step4Title,
      time: `Received at ${routeDestination}`,
      state: "done",
    };
  } else if (stare === "ReceptionatPartial") {
    activeStep = 4;
    isAllCompleted = false;
    etaLabel = "Partial Receipt";
    etaValue = "In progress at warehouse";

    steps[0] = { id: 1, title: step1Title, time: step1Time, state: "done" };
    steps[1] = { id: 2, title: step2Title, time: step2Time, state: "done" };
    steps[2] = { id: 3, title: step3Title, time: `Transit completed (${carrier})`, state: "done" };
    steps[3] = {
      id: 4,
      title: "Partial Receipt",
      time: `Receiving at ${routeDestination}`,
      state: "active",
    };
  } else if (stare === "Expediat" || (stare as string) === "InTranzit" || hasExpediere) {
    activeStep = 3;
    isAllCompleted = false;
    etaLabel = "Estimated Delivery";
    etaValue = comanda.dataLivrarePromisa
      ? `Estimated • ${formatDate(comanda.dataLivrarePromisa)}`
      : comanda.dataLivrareCeruta
        ? `Requested • ${formatDate(comanda.dataLivrareCeruta)}`
        : "In transit";

    steps[0] = { id: 1, title: step1Title, time: step1Time, state: "done" };
    steps[1] = { id: 2, title: step2Title, time: step2Time, state: "done" };
    steps[2] = { id: 3, title: step3Title, time: `In progress (${carrier})`, state: "active" };
    steps[3] = {
      id: 4,
      title: step4Title,
      time: `Awaiting arrival at ${routeDestination}`,
      state: "pending",
    };
  } else if (stare === "Confirmat") {
    activeStep = 2;
    isAllCompleted = false;
    etaLabel = "Supplier Promised Date";
    etaValue = comanda.dataLivrarePromisa
      ? formatDate(comanda.dataLivrarePromisa)
      : "To be confirmed";

    steps[0] = { id: 1, title: step1Title, time: step1Time, state: "done" };
    steps[1] = { id: 2, title: step2Title, time: "In preparation at supplier", state: "active" };
    steps[2] = { id: 3, title: step3Title, time: "Awaiting AWB assignment", state: "pending" };
    steps[3] = { id: 4, title: step4Title, time: "Pending", state: "pending" };
  } else {
    activeStep = 1;
    isAllCompleted = false;
    etaLabel = "Requested Delivery Date";
    etaValue = comanda.dataLivrareCeruta ? formatDate(comanda.dataLivrareCeruta) : "Not specified";

    steps[0] = {
      id: 1,
      title: step1Title,
      time: stare === "Aprobat" ? "Approved, awaiting confirmation" : "Pending approval",
      state: "active",
    };
    steps[1] = { id: 2, title: step2Title, time: "Pending", state: "pending" };
    steps[2] = { id: 3, title: step3Title, time: "Pending", state: "pending" };
    steps[3] = { id: 4, title: step4Title, time: "Pending", state: "pending" };
  }

  return {
    awbNumber: awbNumber || "AWB pending",
    carrier,
    orderNumber,
    supplierName: supplier,
    routeOrigin,
    routeDestination,
    etaLabel,
    etaValue,
    etaColor,
    activeStep,
    isAllCompleted,
    isTerminalBlocked,
    terminalReason,
    steps,
    hasExpediereRecord: hasExpediere,
    expedieriCount: expedieri.length,
  };
}
