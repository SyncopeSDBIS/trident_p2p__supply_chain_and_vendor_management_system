export type StareInspectie =
  | "Programata"
  | "InspectorAlocat"
  | "InDesfasurare"
  | "Conforma"
  | "Neconforma"
  | "InReinspectie"
  | "Inchisa"
  | "Anulata"
  | "InAsteptare"
  | "InCurs"
  | "Finalizata";

export type Verdict =
  | "Conforma"
  | "Neconforma"
  | "Acceptat"
  | "Admis"
  | "Respins"
  | "InReanaliza"
  | "Conditionat"
  | "InAsteptare";

export type StareNCR =
  | "Deschis"
  | "InAnalizaCauzei"
  | "InAnaliza"
  | "ActiuneCorectivaInCurs"
  | "ActiuniStabilite"
  | "Verificat"
  | "InVerificare"
  | "Inchis"
  | "Escaladat"
  | "Anulat";

export interface InspectieListItemDTO {
  idInspectie: string;
  lotId: string;
  comandaId: string;
  furnizorId: string;
  codMaterial: string;
  dataInceput: string;
  dataFinalizare: string | null;
  inspectorId: string | null;
  stareInspectie: StareInspectie;
  verdict: Verdict;
  nivelAql: number;
  dimensiuneEsantion: number;
  numarAcceptare: number;
  numarRespingere: number;
  defecteGasite: number;
}

export interface NCRListItemDTO {
  idNcr: string;
  inspectieId: string;
  furnizorId: string;
  lotId: string;
  cauzaRadacina: string | null;
  descriereActiune: string | null;
  responsabil: string | null;
  termen: string | null;
  stareNcr: StareNCR;
}

export interface InregistreazaVerdictRequest {
  defecteGasite: number;
  observatii?: string;
}
