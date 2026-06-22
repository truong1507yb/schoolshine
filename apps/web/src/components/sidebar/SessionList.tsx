"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";

import { formatTime } from "@/lib/utils";
import type { ChatSession } from "@/types";

type Props = {
  sessions: ChatSession[];
  activeSessionId: string;
  isCreatingSession: boolean;
  chatError: string;
  onSelectSession: (id: string) => void;
  onCreateSession: (title: string) => void;
  onDeleteSession: (id: string, title: string) => void;
};

export function SessionList({
  sessions,
  activeSessionId,
  isCreatingSession,
  chatError,
  onSelectSession,
  onCreateSession,
  onDeleteSession,
}: Props) {
  const [sessionTitle, setSessionTitle] = useState("");

  const handleCreate = () => {
    if (!sessionTitle.trim()) return;
    onCreateSession(sessionTitle.trim());
    setSessionTitle("");
  };

  return (
    <div className="sidebar-panel">
      <div className="sidebar-create">
        <input
          value={sessionTitle}
          onChange={(e) => setSessionTitle(e.target.value)}
          placeholder="Tên hội thoại mới..."
          onKeyDown={(e) => { if (e.key === "Enter") handleCreate(); }}
        />
        <button type="button" onClick={handleCreate} disabled={isCreatingSession || !sessionTitle.trim()}>
          {isCreatingSession ? (
            <span className="spinner" style={{ width: "14px", height: "14px", border: "2px solid rgba(255, 255, 255, 0.3)", borderTopColor: "#fff", borderRadius: "50%", display: "inline-block", animation: "spin 0.8s linear infinite" }} />
          ) : "+"}
        </button>
      </div>
      {chatError ? <p className="sidebar-error">{chatError}</p> : null}
      <nav className="session-list">
        {sessions.length === 0 ? (
          <p className="sidebar-empty">Chưa có hội thoại nào.</p>
        ) : (
          <AnimatePresence initial={false}>
            {sessions.map((session) => (
              <motion.div
                key={session.id}
                initial={{ opacity: 0, y: -8, height: 0 }}
                animate={{ opacity: 1, y: 0, height: "auto" }}
                exit={{ opacity: 0, y: 8, height: 0 }}
                transition={{ duration: 0.2 }}
                className={`session-item ${session.id === activeSessionId ? "is-active" : ""}`}
                style={{ overflow: "hidden" }}
              >
                <button
                  type="button"
                  className="session-item-btn"
                  onClick={() => onSelectSession(session.id)}
                >
                  <span className="session-item-title">{session.title}</span>
                  <span className="session-item-time">{formatTime(session.updated_at)}</span>
                </button>
                <button
                  type="button"
                  className="session-item-delete"
                  title="Xoá hội thoại"
                  onClick={() => onDeleteSession(session.id, session.title)}
                >
                  ×
                </button>
              </motion.div>
            ))}
          </AnimatePresence>
        )}
      </nav>
    </div>
  );
}
