import { apiClient } from "./apiClient";
import {
  InspectieListItemDTO,
  NCRListItemDTO,
  InregistreazaVerdictRequest,
} from "../models/calitate.models";

export const calitateService = {
  async getInspectii(): Promise<InspectieListItemDTO[]> {
    const response = await apiClient.get<any>("/inspectii", { params: { size: 100 } });
    const data = response.data;
    if (Array.isArray(data)) return data;
    if (data && Array.isArray(data.content)) return data.content;
    return [];
  },

  async trimiteVerdict(inspectieId: string, request: InregistreazaVerdictRequest): Promise<void> {
    await apiClient.post(`/inspectii/${inspectieId}/verdict`, request);
  },

  async getNcrs(): Promise<NCRListItemDTO[]> {
    const response = await apiClient.get<any>("/ncr", { params: { size: 100 } });
    const data = response.data;
    if (Array.isArray(data)) return data;
    if (data && Array.isArray(data.content)) return data.content;
    return [];
  },

  async analizeazaCauzaNcr(ncrId: string, cauza: string): Promise<void> {
    await apiClient.post(`/ncr/${ncrId}/cauza`, null, { params: { cauza } });
  },

  async initiazaActiuneNcr(
    ncrId: string,
    payload: { descriere: string; responsabil: string; termen: string }
  ): Promise<void> {
    await apiClient.post(`/ncr/${ncrId}/actiune`, payload);
  },

  async escaladeazaNcr(ncrId: string): Promise<void> {
    await apiClient.post(`/ncr/${ncrId}/escaladare`);
  },

  async verificaNcr(ncrId: string): Promise<void> {
    await apiClient.post(`/ncr/${ncrId}/verificare`);
  },

  async redeschideNcr(ncrId: string, motiv?: string): Promise<void> {
    await apiClient.post(`/ncr/${ncrId}/redeschidere`, null, {
      params: motiv ? { motiv } : undefined,
    });
  },

  async anuleazaNcr(ncrId: string, motiv?: string): Promise<void> {
    await apiClient.post(`/ncr/${ncrId}/anulare`, null, {
      params: motiv ? { motiv } : undefined,
    });
  },

  async inchideNcr(ncrId: string): Promise<void> {
    await apiClient.post(`/ncr/${ncrId}/inchidere`);
  },

  async getDashboard(): Promise<any> {
    const response = await apiClient.get("/calitate/dashboard");
    return response.data;
  },
};
