"use client";

import { useState } from "react";

type Props = {
  isSending: boolean;
  chatError: string;
  pendingImage: File | null;
  onSend: (content: string, image?: File) => void;
  onAttach: (file: File | null) => void;
};

export function Composer({ isSending, chatError, pendingImage, onSend, onAttach }: Props) {
  const [composer, setComposer] = useState("");

  const handleSend = () => {
    if (!composer.trim() && !pendingImage) return;
    onSend(composer, pendingImage ?? undefined);
    setComposer("");
  };

  return (
    <div className="composer">
      {chatError ? <p className="composer-error">{chatError}</p> : null}
      <div className="composer-inner">
        {pendingImage && (
          <div className="composer-attachments">
            <div className="attachment-preview">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" style={{ color: "var(--accent)" }}>
                <rect x="3" y="3" width="18" height="18" rx="2" ry="2" />
                <circle cx="8.5" cy="8.5" r="1.5" />
                <polyline points="21 15 16 10 5 21" />
              </svg>
              <span>{pendingImage.name}</span>
              <span className="attachment-preview-delete" onClick={() => onAttach(null)}>×</span>
            </div>
          </div>
        )}
        <div style={{ display: "flex", width: "100%", alignItems: "flex-end" }}>
          <textarea
            className="composer-textarea"
            value={composer}
            onChange={(e) => setComposer(e.target.value)}
            placeholder="Nhắn tin với SchoolShine AI..."
            rows={1}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); handleSend(); }
            }}
          />
          <div className="composer-toolbar">
            <label className="composer-attach" title="Đính kèm ảnh">
              <input
                type="file"
                accept="image/*"
                onChange={(e) => onAttach(e.target.files?.[0] ?? null)}
              />
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M21.44 11.05l-9.19 9.19a6 6 0 0 1-8.49-8.49l9.19-9.19a4 4 0 0 1 5.66 5.66l-9.2 9.19a2 2 0 0 1-2.83-2.83l8.49-8.48" />
              </svg>
            </label>
            <button
              type="button"
              className="composer-send"
              onClick={handleSend}
              disabled={isSending || (!composer.trim() && !pendingImage)}
            >
              {isSending ? (
                <span className="send-spinner" />
              ) : (
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <line x1="22" y1="2" x2="11" y2="13" />
                  <polygon points="22 2 15 22 11 13 2 9 22 2" />
                </svg>
              )}
            </button>
          </div>
        </div>
      </div>
      <p className="composer-hint">Enter để gửi · Shift+Enter xuống dòng</p>
    </div>
  );
}
