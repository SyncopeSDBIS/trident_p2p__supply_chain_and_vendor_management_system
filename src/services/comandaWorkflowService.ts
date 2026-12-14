import { apiClient } from "./apiClient";
import {
  InregistreazaExpediereRequest,
  InregistreazaReceptieRequest,
  PlanificaLotRequest,
  LotPlanificatResponse,
} from "../models/comanda.models";

export const comandaWorkflowService = {
  async aproba(id: string): Promise<void> {
    await apiClient.post(`/comenzi/${id}/aprobare`);
  },

  async confirma(id: string, dataPromisa: string): Promise<void> {
    await apiClient.post(`/comenzi/${id}/confirmare`, null, {
      params: { dataPromisa },
    });
  },

  async refuza(id: string): Promise<void> {
    await apiClient.post(`/comenzi/${id}/refuz`);
  },

  async anuleaza(id: string, motiv?: string): Promise<void> {
    await apiClient.post(`/comenzi/${id}/anulare`, null, {
      params: motiv ? { motiv } : undefined,
    });
  },

  async returneazaLaDraft(id: string, motiv?: string): Promise<void> {
    await apiClient.post(`/workflows/comenzi/${id}/returnare-draft`, null, {
      params: motiv ? { motiv } : undefined,
    });
  },

  async inchide(id: string): Promise<void> {
    await apiClient.post(`/comenzi/${id}/inchidere`);
  },

  async inregistreazaExpediere(id: string, request: InregistreazaExpediereRequest): Promise<void> {
    await apiClient.post(`/comenzi/${id}/expedieri`, request);
  },

  async inregistreazaReceptie(id: string, request: InregistreazaReceptieRequest): Promise<void> {
    await apiClient.post(`/comenzi/${id}/receptii`, request);
  },

  async planificaLot(id: string, request: PlanificaLotRequest): Promise<LotPlanificatResponse> {
    const response = await apiClient.post<LotPlanificatResponse>(`/comenzi/${id}/loturi`, request);
    return response.data;
  },

  async carantinaLot(id: string, lotId: string): Promise<void> {
    await apiClient.post(`/comenzi/${id}/loturi/${lotId}/carantina`);
  },

  async verdictLot(id: string, lotId: string, rezultat: string): Promise<void> {
    await apiClient.post(`/comenzi/${id}/loturi/${lotId}/verdict`, null, {
      params: { rezultat },
    });
  },

  async returLot(id: string, lotId: string): Promise<void> {
    await apiClient.post(`/comenzi/${id}/loturi/${lotId}/retur`);
  },
};
