"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";

import type { RagDocument } from "@/types";

type Props = {
  documents: RagDocument[];
  isUploading: boolean;
  ragError: string;
  activeIntent: string;
  lastMetadata: Record<string, unknown> | null;
  onUpload: (file: File) => void;
  onDelete: (id: string, filename: string) => void;
};

export function DocumentList({
  documents,
  isUploading,
  ragError,
  activeIntent,
  lastMetadata,
  onUpload,
  onDelete,
}: Props) {
  const [inspectorOpen, setInspectorOpen] = useState(false);

  return (
    <div className="sidebar-panel">
      <label className="doc-upload-btn">
        <input
          type="file"
          accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) onUpload(file);
            e.target.value = "";
          }}
        />
        <svg className="doc-upload-icon" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
          <polyline points="17 8 12 3 7 8" />
          <line x1="12" y1="3" x2="12" y2="15" />
        </svg>
        <span>{isUploading ? "Đang tải lên..." : "Tải lên tài liệu mới (PDF, DOCX)"}</span>
      </label>
      {ragError ? <p className="sidebar-error">{ragError}</p> : null}
      <div className="doc-list">
        {documents.length === 0 ? (
          <p className="sidebar-empty">Chưa có tài liệu nào.</p>
        ) : (
          <AnimatePresence initial={false}>
            {documents.map((doc) => (
              <motion.div
                key={doc.id}
                initial={{ opacity: 0, y: -8, height: 0 }}
                animate={{ opacity: 1, y: 0, height: "auto" }}
                exit={{ opacity: 0, y: 8, height: 0 }}
                transition={{ duration: 0.2 }}
                className="doc-item"
                style={{ overflow: "hidden" }}
              >
                <div className="doc-icon">
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                    <polyline points="14 2 14 8 20 8" />
                    <line x1="16" y1="13" x2="8" y2="13" />
                    <line x1="16" y1="17" x2="8" y2="17" />
                  </svg>
                </div>
                <div className="doc-item-info">
                  <span className="doc-item-name" title={doc.filename}>{doc.filename}</span>
                  <span className="doc-item-meta">{doc.chunk_count} phân đoạn</span>
                </div>
                <button
                  type="button"
                  className="doc-item-delete"
                  title="Xoá tài liệu"
                  onClick={() => onDelete(doc.id, doc.filename)}
                >
                  ×
                </button>
              </motion.div>
            ))}
          </AnimatePresence>
        )}
      </div>

      <div className="debug-section">
        <button type="button" className="debug-toggle" onClick={() => setInspectorOpen((p) => !p)}>
          Debug Trợ Lý
          <span>{inspectorOpen ? "▲" : "▼"}</span>
        </button>
        {inspectorOpen && (
          <dl className="debug-grid">
            <div><dt>Phân tích Ý định (Intent)</dt><dd>{activeIntent || "Chưa xác định"}</dd></div>
            {lastMetadata && (
              <div>
                <dt>Thông tin ngữ cảnh (Metadata)</dt>
                <dd><pre>{JSON.stringify(lastMetadata, null, 2)}</pre></dd>
              </div>
            )}
          </dl>
        )}
      </div>
    </div>
  );
}
