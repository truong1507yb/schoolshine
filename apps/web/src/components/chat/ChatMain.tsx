"use client";

import { useEffect, useState } from "react";

import { useAuth } from "@/context/AuthContext";
import { useChat } from "@/hooks/useChat";
import { useDocuments } from "@/hooks/useDocuments";
import { useSessions } from "@/hooks/useSessions";
import { AppNav } from "@/components/nav/AppNav";
import { AppSidebar } from "@/components/sidebar/AppSidebar";
import { Composer } from "./Composer";
import { QuickActions } from "./QuickActions";
import { Transcript } from "./Transcript";
import "@/styles/nav.css";
import "@/styles/chat.css";

export function ChatMain() {
  const { accessToken, currentUser, initializedForTokenRef } = useAuth();

  const sessions = useSessions();
  const documents = useDocuments();
  const chat = useChat(sessions.activeSessionId);

  const [pendingImage, setPendingImage] = useState<File | null>(null);

  // Bootstrap sessions and documents once per token (user is resolved in AuthContext)
  useEffect(() => {
    if (!accessToken) { initializedForTokenRef.current = null; return; }
    if (initializedForTokenRef.current === accessToken) return;
    initializedForTokenRef.current = accessToken;
    void Promise.all([sessions.fetchSessions(), documents.fetchDocuments()]).catch(() => {
      // errors surfaced within individual hooks
    });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [accessToken]);

  const handleSend = (content: string, image?: File) => {
    void chat.sendMessage(content, image);
    setPendingImage(null);
  };

  if (!currentUser) return null;

  return (
    <div className="app-shell">
      <AppNav connectionStatus={chat.connectionStatus} activeSession={sessions.activeSession} />
      <div className="app-body">
        <AppSidebar
          sessions={sessions.sessions}
          activeSessionId={sessions.activeSessionId}
          isCreatingSession={sessions.isCreatingSession}
          chatError={sessions.chatError}
          onSelectSession={sessions.setActiveSessionId}
          onCreateSession={(title) => void sessions.createSession(title)}
          onDeleteSession={(id, title) => void sessions.deleteSession(id, title)}
          documents={documents.documents}
          isUploading={documents.isUploading}
          ragError={documents.ragError}
          activeIntent={chat.activeIntent}
          lastMetadata={chat.lastMetadata}
          onUpload={(file) => void documents.uploadDocument(file)}
          onDeleteDocument={(id, filename) => void documents.deleteDocument(id, filename)}
        />
        <main className="chat-main">
          <QuickActions isSending={chat.isSending} onSend={(prompt) => handleSend(prompt)} />
          <Transcript
            messages={chat.messages}
            currentUser={currentUser}
            isWaitingFirstChunk={chat.isWaitingFirstChunk}
            isSending={chat.isSending}
            transcriptRef={chat.transcriptRef}
          />
          <Composer
            isSending={chat.isSending}
            chatError={chat.chatError}
            pendingImage={pendingImage}
            onSend={handleSend}
            onAttach={setPendingImage}
          />
        </main>
      </div>
    </div>
  );
}
