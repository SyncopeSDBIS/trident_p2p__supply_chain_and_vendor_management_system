import { apiClient } from "./apiClient";

export interface Reconciliere3WayResponse {
  status: "SUCCESS" | "ERROR";
  message: string;
}

export const facturaWorkflowService = {
  async reconciliere3Way(facturaId: string): Promise<Reconciliere3WayResponse> {
    const response = await apiClient.post<Reconciliere3WayResponse>(
      `/workflows/facturi/${facturaId}/reconciliere-3way`
    );
    return response.data;
  },

  async autorizeazaPlata(facturaId: string): Promise<void> {
    await apiClient.post(`/workflows/facturi/${facturaId}/autorizare-plata`);
  },
};
