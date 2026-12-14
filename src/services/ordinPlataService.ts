import { apiClient } from "./apiClient";
import { OrdinPlataListItemDTO } from "../models/factura.models";

export const ordinPlataService = {
  async getOrdinePlata(): Promise<OrdinPlataListItemDTO[]> {
    const response = await apiClient.get<any>("/ordine-plata", { params: { size: 100 } });
    const data = response.data;
    if (Array.isArray(data)) return data;
    if (data && Array.isArray(data.content)) return data.content;
    return [];
  },

  async creeazaOrdinPlata(
    facturaId: string,
    payload: { suma: number; moneda: string }
  ): Promise<{ id: string }> {
    const response = await apiClient.post<{ id: string }>(
      `/facturi/${facturaId}/ordine-plata`,
      payload
    );
    return response.data;
  },

  async transmite(id: string, iban: string): Promise<void> {
    await apiClient.post(`/ordine-plata/${id}/transmitere`, null, {
      params: { iban },
    });
  },

  async aproba(id: string): Promise<void> {
    await apiClient.post(`/ordine-plata/${id}/aprobare`);
  },

  async executa(id: string): Promise<void> {
    await apiClient.post(`/ordine-plata/${id}/executie`);
  },

  async anuleaza(id: string, motiv?: string): Promise<void> {
    await apiClient.post(`/ordine-plata/${id}/anulare`, null, {
      params: motiv ? { motiv } : undefined,
    });
  },
};
