"use client";

import { startTransition, useState } from "react";

import { useAuth } from "@/context/AuthContext";
import { getApiBaseUrl } from "@/lib/api";
import type { RagDocument } from "@/types";

export function useDocuments() {
  const { accessToken, authorizedFetch } = useAuth();
  const [documents, setDocuments] = useState<RagDocument[]>([]);
  const [isUploading, setIsUploading] = useState(false);
  const [ragError, setRagError] = useState("");

  const fetchDocuments = async () => {
    if (!accessToken) return;
    const res = await authorizedFetch(`${getApiBaseUrl()}/rag/documents`);
    if (!res.ok) throw new Error("Không thể tải tài liệu.");
    setDocuments((await res.json()) as RagDocument[]);
  };

  const uploadDocument = async (file: File) => {
    if (!accessToken) return;
    setRagError("");
    setIsUploading(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      const res = await authorizedFetch(`${getApiBaseUrl()}/rag/upload`, { method: "POST", body: formData });
      if (!res.ok) {
        const payload = (await res.json()) as { detail?: string };
        throw new Error(payload.detail ?? "Không thể tải tài liệu.");
      }
      const doc = (await res.json()) as RagDocument;
      startTransition(() => setDocuments((current) => [doc, ...current]));
    } catch (error) {
      setRagError(error instanceof Error ? error.message : "Không thể tải tài liệu.");
    } finally {
      setIsUploading(false);
    }
  };

  const deleteDocument = async (documentId: string, filename: string) => {
    if (!accessToken) return;
    if (!window.confirm(`Xoá tài liệu "${filename}"? Hành động này không thể hoàn tác.`)) return;
    const res = await authorizedFetch(`${getApiBaseUrl()}/rag/documents/${documentId}`, { method: "DELETE" });
    if (!res.ok) { setRagError("Không thể xoá tài liệu."); return; }
    startTransition(() => setDocuments((current) => current.filter((d) => d.id !== documentId)));
  };

  return {
    documents,
    isUploading,
    ragError,
    setRagError,
    fetchDocuments,
    uploadDocument,
    deleteDocument,
  };
}
