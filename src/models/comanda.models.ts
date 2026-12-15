import { z } from "zod";

export type StareComanda =
  | "Solicitat"
  | "Aprobat"
  | "Confirmat"
  | "Expediat"
  | "Receptionat"
  | "ReceptionatPartial"
  | "Inchis"
  | "Anulat"
  | "Refuzat";

export interface LinieComandaDTO {
  codMaterial: string;
  cantitate: number;
  unitateMasura: string;
  pretUnitar: number;
  moneda: string;
}

export interface LotDetaliiDTO {
  idLot: string;
  codLot: string;
  codMaterial: string;
  cantitate: number;
  cantitatePrimita: number;
  unitateMasura: string;
  dataProductie: string | null;
  dataExpirare: string | null;
  stareLot: string;
}

export interface ExpediereDetaliiDTO {
  transportator: string;
  nrAwb: string;
  dataExpediere: string;
  loturiIds: string[];
}

export interface ComandaListItemDTO {
  id: string;
  numarComanda: string;
  furnizorId: string;
  cumparatorId: string;
  dataComanda: string;
  dataLivrareCeruta: string;
  dataLivrarePromisa: string | null;
  depozit: string;
  stareComanda: StareComanda;
  numarLinii: number;
  numarLoturi: number;
  valoareTotalaEstimata: number;
  moneda?: string;
}

export interface ComandaDetaliiDTO {
  id: string;
  numarComanda: string;
  furnizorId: string;
  furnizorDenumire?: string | null;
  furnizorLocalitate?: string | null;
  cumparatorId: string;
  dataComanda: string;
  dataLivrareCeruta: string;
  dataLivrarePromisa: string | null;
  depozit: string;
  stareComanda: StareComanda;
  linii: LinieComandaDTO[];
  loturi: LotDetaliiDTO[];
  expedieri: ExpediereDetaliiDTO[];
}

export const linieComandaSchema = z.object({
  materialCod: z.string().min(1, "Material SKU is required"),
  cantitate: z.number().positive("Quantity must be greater than zero"),
  unitateMasura: z.string().min(1, "Unit of measure is required"),
  pretUnitar: z.number().min(0, "Unit price cannot be negative"),
  moneda: z.string().length(3, "Currency must be a 3-letter ISO code (e.g. RON, EUR)"),
});

export const creeazaComandaSchema = z.object({
  numarComanda: z.string().trim().min(3, "Purchase order number must be at least 3 characters"),
  furnizorId: z.string().uuid("Please select an approved vendor"),
  cumparatorId: z.union([z.string().uuid("Invalid buyer ID"), z.literal("")]).optional(),
  dataLivrareCeruta: z.string().min(10, "Requested delivery date is required (YYYY-MM-DD)"),
  depozit: z.string().trim().min(1, "Receiving warehouse is required"),
  linii: z.array(linieComandaSchema).min(1, "Order must contain at least one line item"),
});

export type CreeazaComandaFormData = z.infer<typeof creeazaComandaSchema>;

export interface InregistreazaExpediereRequest {
  transportator: string;
  awb: string;
  loturiIds: string[];
}

export interface InregistreazaReceptieRequest {
  lotId: string;
  cantitate: number;
  unitate?: string;
}

export interface PlanificaLotRequest {
  codLot: string;
  materialCod: string;
  cantitate: number;
  unitate: string;
  dataProductie?: string | null;
  dataExpirare?: string | null;
}

export interface LotPlanificatResponse {
  lotId: string;
  codLot: string;
}
