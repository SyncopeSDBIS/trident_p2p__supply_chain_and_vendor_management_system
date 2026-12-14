export type StareFurnizor = "InEvaluare" | "Aprobat" | "Blocat" | "Suspendat";

export interface FurnizorSummaryDTO {
  id: string;
  denumire: string;
  codFiscal?: string;
  cui?: string;
  localitate?: string;
  iban: string;
  moneda: string;
  stare: StareFurnizor;
  ultimulScor?: number;
  scorCalitate?: number;
  calificativ?: string;
}

export interface InregistreazaFurnizorRequest {
  denumire: string;
  codFiscal: string;
  cui?: string;
  iban?: string;
  moneda?: string;
}
