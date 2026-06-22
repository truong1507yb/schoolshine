"use client";

import { startTransition, useRef, useState } from "react";

import { useAuth } from "@/context/AuthContext";
import { getApiBaseUrl } from "@/lib/api";
import type { ChatSession } from "@/types";

export function useSessions() {
  const { accessToken, authorizedFetch, initializedForTokenRef } = useAuth();
  const [sessions, setSessions] = useState<ChatSession[]>([]);
  const [activeSessionId, setActiveSessionId] = useState("");
  const [isCreatingSession, setIsCreatingSession] = useState(false);
  const [chatError, setChatError] = useState("");

  const activeSession = sessions.find((s) => s.id === activeSessionId) ?? null;

  const fetchSessions = async () => {
    if (!accessToken) return;
    const res = await authorizedFetch(`${getApiBaseUrl()}/chat/sessions`);
    if (!res.ok) throw new Error("Không thể tải danh sách phiên.");
    const data = (await res.json()) as ChatSession[];
    setSessions(data);
    if (!activeSessionId && data[0]) setActiveSessionId(data[0].id);
  };

  const createSession = async (title: string) => {
    if (!accessToken) return;
    setIsCreatingSession(true);
    try {
      const res = await authorizedFetch(`${getApiBaseUrl()}/chat/sessions`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: title.trim() || "Hội thoại mới" }),
      });
      const payload = (await res.json()) as ChatSession & { detail?: string };
      if (!res.ok) {
        throw new Error(payload.detail ?? "Không thể tạo phiên.");
      }
      const data = payload;
      startTransition(() => {
        setSessions((current) => [data, ...current]);
        setActiveSessionId(data.id);
      });
    } catch (error) {
      setChatError(error instanceof Error ? error.message : "Không thể tạo phiên.");
    } finally {
      setIsCreatingSession(false);
    }
  };

  const deleteSession = async (sessionId: string, title: string) => {
    if (!accessToken) return;
    if (!window.confirm(`Xoá phiên "${title}"? Hành động này không thể hoàn tác.`)) return;
    const res = await authorizedFetch(`${getApiBaseUrl()}/chat/sessions/${sessionId}`, { method: "DELETE" });
    if (!res.ok) { setChatError("Không thể xoá phiên."); return; }
    startTransition(() => {
      setSessions((current) => current.filter((s) => s.id !== sessionId));
      if (activeSessionId === sessionId) setActiveSessionId("");
    });
  };

  return {
    sessions,
    activeSessionId,
    activeSession,
    setActiveSessionId,
    createSession,
    deleteSession,
    fetchSessions,
    isCreatingSession,
    chatError,
    setChatError,
    initializedForTokenRef,
  };
}
