import { apiClient } from "./apiClient";
import { FurnizorSummaryDTO, InregistreazaFurnizorRequest } from "../models/furnizor.models";

export const furnizorService = {
  async getFurnizori(): Promise<FurnizorSummaryDTO[]> {
    const response = await apiClient.get<any>("/furnizori", { params: { size: 100 } });
    const data = response.data;
    const raw: any[] = Array.isArray(data)
      ? data
      : data && Array.isArray(data.content)
        ? data.content
        : [];
    return raw.map((f: any) => ({
      id: f.id,
      denumire: f.denumire,
      codFiscal: f.codFiscal || f.cui || "",
      cui: f.codFiscal || f.cui || "",
      iban: f.iban || "",
      moneda: f.moneda || "RON",
      stare: f.stare,
      ultimulScor: f.ultimulScor ?? f.scorCalitate ?? 100,
      scorCalitate: f.ultimulScor ?? f.scorCalitate ?? 100,
      calificativ: f.calificativ,
      localitate: f.localitate,
    }));
  },

  async getFurnizorById(id: string): Promise<FurnizorSummaryDTO> {
    const response = await apiClient.get<any>(`/furnizori/${id}`);
    const f = response.data;
    return {
      id: f.id,
      denumire: f.denumire,
      codFiscal: f.codFiscal || f.cui || "",
      cui: f.codFiscal || f.cui || "",
      iban: f.iban || "",
      moneda: f.moneda || "RON",
      stare: f.stare,
      ultimulScor: f.ultimulScor ?? f.scorCalitate ?? 100,
      scorCalitate: f.ultimulScor ?? f.scorCalitate ?? 100,
      calificativ: f.calificativ,
      localitate: f.localitate,
    };
  },

  async inregistreaza(req: InregistreazaFurnizorRequest): Promise<{ id: string }> {
    const payload = {
      denumire: req.denumire,
      codFiscal: req.codFiscal || req.cui,
      iban: req.iban,
      moneda: req.moneda,
    };
    const response = await apiClient.post<{ id: string }>("/furnizori", payload);
    return response.data;
  },

  async actualizeaza(
    id: string,
    payload: {
      denumire?: string;
      iban?: string;
      moneda?: string;
      termenPlataZile?: number;
    }
  ): Promise<void> {
    await apiClient.put(`/furnizori/${id}`, payload);
  },

  async sterge(id: string): Promise<void> {
    await apiClient.delete(`/furnizori/${id}`);
  },

  async aproba(id: string): Promise<void> {
    await apiClient.post(`/furnizori/${id}/aprobare`);
  },

  async califica(id: string, decizie: string = "APROBA", motiv?: string): Promise<void> {
    await apiClient.post(`/furnizori/${id}/calificare`, { decizie, motiv });
  },

  async blocheaza(id: string, motiv?: string): Promise<void> {
    await apiClient.post(`/furnizori/${id}/blocare`, null, { params: { motiv } });
  },

  async suspenda(id: string, motiv?: string): Promise<void> {
    await apiClient.post(`/furnizori/${id}/suspendare`, null, { params: { motiv } });
  },

  async reactiveaza(id: string, motiv?: string): Promise<void> {
    await apiClient.post(`/furnizori/${id}/reactivare`, null, {
      params: motiv ? { motiv } : undefined,
    });
  },

  async getScorecards(id: string): Promise<any[]> {
    const response = await apiClient.get<any[]>(`/furnizori/${id}/scorecards`);
    return response.data;
  },
};
