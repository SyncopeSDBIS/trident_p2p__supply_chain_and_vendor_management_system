import React, { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { documentService } from "@/services/documentService";
import { Button } from "@/components/ui/button";
import { Alert } from "@/components/ui/alert";
import { FileText, Upload, Download, Paperclip } from "lucide-react";
import { formatDate } from "@/lib/utils";
import { TridentEmptyState } from "@/components/ui/TridentEmptyState";

const ALLOWED_EXTENSIONS = ["pdf", "png", "jpg", "jpeg", "docx", "xml"];
const MAX_FILE_SIZE_BYTES = 15 * 1024 * 1024;

export function DocumentAttachmentPanel({ referintaId }: { referintaId: string }) {
  const queryClient = useQueryClient();
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [tipDocument, setTipDocument] = useState("Contract");
  const [validationError, setValidationError] = useState<string | null>(null);

  const { data: documente = [] } = useQuery({
    queryKey: ["documente", referintaId],
    queryFn: () => documentService.getByReferinta(referintaId),
    enabled: !!referintaId,
  });

  const uploadMutation = useMutation({
    mutationFn: () => documentService.upload(selectedFile!, tipDocument, referintaId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["documente", referintaId] });
      setSelectedFile(null);
      setValidationError(null);
    },
  });

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setValidationError(null);
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      const extension = file.name.split(".").pop()?.toLowerCase() || "";

      if (!ALLOWED_EXTENSIONS.includes(extension)) {
        setValidationError(
          `Extension .${extension} rejected. Allowed: ${ALLOWED_EXTENSIONS.join(", ").toUpperCase()}`
        );
        e.target.value = "";
        setSelectedFile(null);
        return;
      }

      if (file.size > MAX_FILE_SIZE_BYTES) {
        setValidationError(
          `File exceeds 15 MB limit (${(file.size / (1024 * 1024)).toFixed(2)} MB).`
        );
        e.target.value = "";
        setSelectedFile(null);
        return;
      }

      setSelectedFile(file);
    }
  };

  return (
    <div className="bg-white dark:bg-[#111113] border border-slate-200 dark:border-zinc-800 rounded-[4px] p-3 space-y-3">
      <div className="flex items-center justify-between border-b border-slate-200 dark:border-zinc-800 pb-2">
        <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-600 dark:text-zinc-400">
          <Paperclip className="h-3.5 w-3.5" strokeWidth={1.5} />
          <span>DMS Attachments</span>
        </div>
        <span className="text-[11px] font-mono text-slate-500 dark:text-zinc-400 tabular-nums">
          {documente.length} files
        </span>
      </div>

      {validationError && (
        <Alert variant="destructive" title="Validation Error">
          {validationError}
        </Alert>
      )}

      <div className="p-2.5 bg-[#F8FAFC] dark:bg-[#18181B] border border-slate-200 dark:border-zinc-800 rounded-[4px] flex flex-col sm:flex-row items-stretch sm:items-center gap-2 text-xs">
        <input
          type="file"
          id="doc-upload"
          accept=".pdf,.png,.jpg,.jpeg,.docx,.xml"
          onChange={handleFileChange}
          className="flex-1 text-xs file:mr-2 file:py-1 file:px-2 file:rounded-[4px] file:border-0 file:text-xs file:font-medium file:bg-[#002B5B] file:text-white hover:file:bg-[#001F42] cursor-pointer"
        />

        <select
          value={tipDocument}
          onChange={(e) => setTipDocument(e.target.value)}
          className="h-8 rounded-[4px] border border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#111113] text-slate-900 dark:text-zinc-100 px-2 text-xs"
        >
          <option value="Contract">Contract</option>
          <option value="FacturaScanata">Scanned Invoice</option>
          <option value="CertificatCalitate">Quality Certificate</option>
          <option value="AvizInsotire">Dispatch Note</option>
        </select>

        <Button
          size="sm"
          disabled={!selectedFile || uploadMutation.isPending}
          onClick={() => uploadMutation.mutate()}
          className="gap-1.5 shrink-0"
        >
          <Upload className="h-3.5 w-3.5" strokeWidth={1.5} />
          <span>{uploadMutation.isPending ? "Uploading..." : "Upload File"}</span>
        </Button>
      </div>

      <ul className="divide-y divide-slate-200 dark:divide-zinc-800 text-xs">
        {documente.map((doc) => (
          <li
            key={doc.id}
            className="py-1.5 px-2 flex items-center justify-between hover:bg-[#F1F5F9] dark:hover:bg-[#18181B]"
          >
            <div className="flex items-center gap-2 min-w-0">
              <FileText
                className="h-3.5 w-3.5 text-slate-500 dark:text-zinc-400 shrink-0"
                strokeWidth={1.5}
              />
              <div className="min-w-0">
                <span className="font-medium text-slate-900 dark:text-zinc-100 block truncate">
                  {doc.numeFisier}
                </span>
                <span className="text-[11px] font-mono text-slate-500 dark:text-zinc-400 tabular-nums">
                  {doc.tipDocument} • {(doc.dimensiuneBytes / 1024).toFixed(1)} KB •{" "}
                  {formatDate(doc.dataIncarcare)}
                </span>
              </div>
            </div>

            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => documentService.downloadDocument(doc.id, doc.numeFisier)}
              className="gap-1 shrink-0"
            >
              <Download className="h-3.5 w-3.5" strokeWidth={1.5} />
              <span>Download</span>
            </Button>
          </li>
        ))}
        {documente.length === 0 && (
          <li className="py-2 list-none">
            <TridentEmptyState
              variant="empty-documents"
              title="No documents attached to this record."
              description="Upload a contract, invoice scan, or certificate above."
            />
          </li>
        )}
      </ul>
    </div>
  );
}
