import { z } from "zod";

export type StareFactura =
  | "Inregistrata"
  | "InVerificare"
  | "Blocata"
  | "BlocataDiscrepante"
  | "Contestata"
  | "AprobataLaPlata"
  | "Reconciliata"
  | "PartialPlatita"
  | "Platita"
  | "Anulata"
  | "Stornata";

export type StareNIR =
  | "Generat"
  | "Inregistrat"
  | "InReconciliere"
  | "CuDiscrepante"
  | "Reconciliat"
  | "Contabilizat"
  | "Stornat";

export type StareOrdinPlata =
  | "Creat"
  | "Generat"
  | "InAprobare"
  | "Aprobat"
  | "TransmisLaBanca"
  | "Transmis"
  | "Executat"
  | "RespinsDeBanca"
  | "Respins"
  | "Anulat";

export interface FacturaListItemDTO {
  id: string;
  serieSiNumar: string;
  furnizorId: string;
  comandaId: string;
  dataEmitere: string;
  dataScadenta: string;
  valoareTotala: number;
  sumaPlatita: number;
  restDePlata: number;
  moneda: string;
  stareFactura: StareFactura;
  furnizorBlocat: boolean;
}

export interface LinieFacturaDetaliiDTO {
  codMaterial: string;
  cantitate: number;
  unitateMasura: string;
  pretUnitar: number;
  moneda: string;
  cotaTva: number;
}

export interface FacturaDetaliiDTO {
  id: string;
  serie: string;
  numar: string;
  furnizorId: string;
  comandaId: string;
  dataEmitere: string;
  dataScadenta: string;
  valoareFaraTva: number;
  valoareTva: number;
  valoareTotala: number;
  sumaPlatita: number;
  restDePlata: number;
  moneda: string;
  stareFactura: StareFactura;
  furnizorBlocat: boolean;
  linii: LinieFacturaDetaliiDTO[];
}

export interface NIRLinieDTO {
  lotId: string;
  codMaterial: string;
  cantitateReceptionata: number;
  unitateMasura: string;
}

export interface NIRListItemDTO {
  id: string;
  numarNIR: string;
  comandaId: string;
  eventSursaId: string;
  dataReception: string;
  stareNIR: StareNIR;
  linii: NIRLinieDTO[];
}

export interface OrdinPlataListItemDTO {
  id: string;
  facturaId: string;
  suma: number;
  moneda: string;
  creatDe: string;
  aprobatDe: string | null;
  stareOrdin: StareOrdinPlata;
  referintaBancara: string | null;
  motivRespingere: string | null;
  dataAprobare: string | null;
  dataExecutie: string | null;
}

export const inregistreazaFacturaSchema = z.object({
  serie: z.string().min(1, "Invoice series is required"),
  numar: z.string().min(1, "Invoice number is required"),
  dataEmitere: z.string().min(10, "Issue date is required"),
  dataScadenta: z.string().min(10, "Due date is required"),
  comandaId: z.string().uuid("Invalid purchase order ID"),
  furnizorId: z.string().uuid("Invalid vendor ID"),
  moneda: z
    .string()
    .trim()
    .toUpperCase()
    .regex(
      /^[A-Z]{3}$/,
      "Currency must be a valid 3-letter ISO-4217 code (e.g. RON, EUR, USD, GBP)"
    ),
  materialCod: z.string().min(1, "Material SKU is required"),
  cantitate: z.number().positive("Quantity must be greater than zero"),
  unitate: z.string().min(1, "Unit of measure is required"),
  pretUnitar: z.number().min(0, "Unit price cannot be negative"),
});

export type InregistreazaFacturaFormData = z.infer<typeof inregistreazaFacturaSchema>;
