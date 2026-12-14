import { apiClient } from "./apiClient";
import { NIRListItemDTO } from "../models/factura.models";

export const nirService = {
  async getNiruri(params?: { size?: number; page?: number }): Promise<NIRListItemDTO[]> {
    const finalParams = { size: 100, ...params };
    const response = await apiClient.get<any>("/nir", { params: finalParams });
    const data = response.data;
    if (Array.isArray(data)) return data;
    if (data && Array.isArray(data.content)) return data.content;
    return [];
  },

  async contabilizeaza(id: string): Promise<void> {
    await apiClient.post(`/nir/${id}/contabilizare`);
  },

  async storneaza(id: string, motiv?: string): Promise<void> {
    await apiClient.post(`/nir/${id}/stornare`, null, { params: { motiv } });
  },

  async creeazaNir(data: any): Promise<{ id: string }> {
    const response = await apiClient.post<{ id: string }>("/nir", data);
    return response.data;
  },
};
