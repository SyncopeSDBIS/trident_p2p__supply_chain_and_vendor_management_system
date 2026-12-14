import { apiClient } from "./apiClient";
import {
  ComandaListItemDTO,
  ComandaDetaliiDTO,
  CreeazaComandaFormData,
} from "../models/comanda.models";

export const comandaService = {
  async getComenzi(params?: {
    furnizorId?: string;
    stare?: string;
    page?: number;
    size?: number;
  }): Promise<ComandaListItemDTO[]> {
    const finalParams = { size: 100, ...params };
    const response = await apiClient.get<any>("/comenzi", { params: finalParams });
    const data = response.data;
    if (Array.isArray(data)) return data;
    if (data && Array.isArray(data.content)) return data.content;
    return [];
  },

  async getComandaById(id: string): Promise<ComandaDetaliiDTO> {
    const response = await apiClient.get<ComandaDetaliiDTO>(`/comenzi/${id}`);
    return response.data;
  },

  async createComanda(data: CreeazaComandaFormData): Promise<{ comandaId: string }> {
    const payload = {
      numarComanda: data.numarComanda,
      furnizorId: data.furnizorId,
      cumparatorId: data.cumparatorId,
      dataLivrareCeruta: data.dataLivrareCeruta,
      depozit: data.depozit,
      linii: data.linii.map((l) => ({
        materialCod: l.materialCod,
        cantitate: l.cantitate,
        unitateMasura: l.unitateMasura,
        pretUnitar: l.pretUnitar,
        moneda: l.moneda,
      })),
    };
    const response = await apiClient.post<{ id: string; numarComanda: string }>(
      "/comenzi",
      payload
    );
    return { comandaId: response.data.id };
  },

  async updateComanda(
    id: string,
    payload: { dataLivrareCeruta?: string; depozit?: string }
  ): Promise<void> {
    await apiClient.put(`/comenzi/${id}`, { id, ...payload });
  },

  async deleteComanda(id: string): Promise<void> {
    await apiClient.delete(`/comenzi/${id}`);
  },

  async getTraceability(codLot: string): Promise<any> {
    const response = await apiClient.get(`/comenzi/loturi/${codLot}/trasabilitate`);
    return response.data;
  },

  async getOtifReports(): Promise<any> {
    const response = await apiClient.get("/comenzi/rapoarte/otif");
    return response.data;
  },
};
