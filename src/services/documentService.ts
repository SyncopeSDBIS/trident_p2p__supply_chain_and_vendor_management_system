import { apiClient } from "./apiClient";
import { DocumentMetadataDTO } from "../models/document.models";

export const documentService = {
  async getByReferinta(referintaId: string): Promise<DocumentMetadataDTO[]> {
    const response = await apiClient.get<DocumentMetadataDTO[]>(
      `/documente/referinta/${referintaId}`
    );
    return response.data;
  },

  async upload(file: File, tipDocument: string, referintaId: string): Promise<DocumentMetadataDTO> {
    const formData = new FormData();
    formData.append("fisier", file);
    formData.append("tipDocument", tipDocument);
    formData.append("referintaId", referintaId);

    const response = await apiClient.post<DocumentMetadataDTO>("/documente/incarca", formData, {
      headers: { "Content-Type": "multipart/form-data" },
    });
    return response.data;
  },

  getDownloadUrl(id: string): string {
    const base = apiClient.defaults.baseURL || "/api";
    return `${base.replace(/\/$/, "")}/documente/${id}/descarca`;
  },

  async downloadDocument(id: string, fileName: string): Promise<void> {
    const response = await apiClient.get<Blob>(`/documente/${id}/descarca`, {
      responseType: "blob",
    });
    const blobUrl = window.URL.createObjectURL(response.data);
    const link = document.createElement("a");
    link.href = blobUrl;
    link.download = fileName;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(blobUrl);
  },

  async deleteDocument(id: string): Promise<void> {
    await apiClient.delete(`/documente/${id}`);
  },
};
