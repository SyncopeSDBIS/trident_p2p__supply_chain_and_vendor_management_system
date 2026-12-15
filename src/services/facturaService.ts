import { apiClient } from "./apiClient";
import {
  FacturaListItemDTO,
  FacturaDetaliiDTO,
  InregistreazaFacturaFormData,
} from "../models/factura.models";

export const facturaService = {
  async getFacturi(params?: { size?: number; page?: number }): Promise<FacturaListItemDTO[]> {
    const finalParams = { size: 100, ...params };
    const response = await apiClient.get<any>("/facturi", { params: finalParams });
    const data = response.data;
    if (Array.isArray(data)) return data;
    if (data && Array.isArray(data.content)) return data.content;
    return [];
  },

  async getFacturaById(id: string): Promise<FacturaDetaliiDTO> {
    const response = await apiClient.get<FacturaDetaliiDTO>(`/facturi/${id}`);
    return response.data;
  },

  async getFacturiScadente(): Promise<FacturaListItemDTO[]> {
    const response = await apiClient.get<any>("/facturi/scadente");
    const data = response.data;
    if (Array.isArray(data)) return data;
    if (data && Array.isArray(data.content)) return data.content;
    return [];
  },

  async inregistreazaFactura(data: InregistreazaFacturaFormData): Promise<{ facturaId: string }> {
    const response = await apiClient.post<{ facturaId: string }>("/facturi", data);
    return response.data;
  },

  async actualizeazaFactura(id: string, dataScadenta: string): Promise<void> {
    await apiClient.patch(`/v1/facturi/${id}`, { dataScadenta });
  },

  async stergeFactura(id: string): Promise<void> {
    await apiClient.delete(`/v1/facturi/${id}`);
  },

  async contesteaza(id: string, motiv: string): Promise<void> {
    await apiClient.post(`/facturi/${id}/contestare`, null, { params: { motiv } });
  },

  async rezolvaContestatie(id: string, motiv?: string): Promise<void> {
    await apiClient.post(`/facturi/${id}/rezolvare-contestatie`, null, {
      params: motiv ? { motiv } : undefined,
    });
  },

  async aprobaCuOverride(id: string, motiv: string): Promise<void> {
    await apiClient.post(`/facturi/${id}/aprobare-override`, null, {
      params: { motiv },
    });
  },
};
