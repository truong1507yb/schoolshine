"use client";

import { motion } from "framer-motion";
import { useState } from "react";

import { DocumentList } from "./DocumentList";
import { SessionList } from "./SessionList";
import type { ChatSession, RagDocument } from "@/types";
import "@/styles/sidebar.css";

type Props = {
  sessions: ChatSession[];
  activeSessionId: string;
  isCreatingSession: boolean;
  chatError: string;
  onSelectSession: (id: string) => void;
  onCreateSession: (title: string) => void;
  onDeleteSession: (id: string, title: string) => void;
  documents: RagDocument[];
  isUploading: boolean;
  ragError: string;
  activeIntent: string;
  lastMetadata: Record<string, unknown> | null;
  onUpload: (file: File) => void;
  onDeleteDocument: (id: string, filename: string) => void;
};

export function AppSidebar(props: Props) {
  const [sidebarTab, setSidebarTab] = useState<"sessions" | "docs">("sessions");

  return (
    <aside className="app-sidebar">
      <div className="sidebar-tabs">
        <button
          type="button"
          className={sidebarTab === "sessions" ? "is-active" : ""}
          onClick={() => setSidebarTab("sessions")}
        >
          Hội thoại
          {sidebarTab === "sessions" && (
            <motion.div
              layoutId="activeSidebarTab"
              className="sidebar-tabs-indicator"
              transition={{ type: "spring", stiffness: 380, damping: 30 }}
            />
          )}
        </button>
        <button
          type="button"
          className={sidebarTab === "docs" ? "is-active" : ""}
          onClick={() => setSidebarTab("docs")}
        >
          Tài liệu {props.documents.length > 0 ? <em>{props.documents.length}</em> : null}
          {sidebarTab === "docs" && (
            <motion.div
              layoutId="activeSidebarTab"
              className="sidebar-tabs-indicator"
              transition={{ type: "spring", stiffness: 380, damping: 30 }}
            />
          )}
        </button>
      </div>

      {sidebarTab === "sessions" ? (
        <SessionList
          sessions={props.sessions}
          activeSessionId={props.activeSessionId}
          isCreatingSession={props.isCreatingSession}
          chatError={props.chatError}
          onSelectSession={props.onSelectSession}
          onCreateSession={props.onCreateSession}
          onDeleteSession={props.onDeleteSession}
        />
      ) : (
        <DocumentList
          documents={props.documents}
          isUploading={props.isUploading}
          ragError={props.ragError}
          activeIntent={props.activeIntent}
          lastMetadata={props.lastMetadata}
          onUpload={props.onUpload}
          onDelete={props.onDeleteDocument}
        />
      )}
    </aside>
  );
}
