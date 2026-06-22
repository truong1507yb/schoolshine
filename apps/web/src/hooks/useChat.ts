"use client";

import {
  startTransition,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";

import { useAuth } from "@/context/AuthContext";
import { getApiBaseUrl, getWsBaseUrl } from "@/lib/api";
import { readFileAsBase64 } from "@/lib/utils";
import type { ChatMessage, ConnectionStatus, WsPayload } from "@/types";

export function useChat(activeSessionId: string) {
  const { accessToken, authorizedFetch } = useAuth();

  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [connectionStatus, setConnectionStatus] = useState<ConnectionStatus>("disconnected");
  const [isSending, setIsSending] = useState(false);
  const [isWaitingFirstChunk, setIsWaitingFirstChunk] = useState(false);
  const [activeIntent, setActiveIntent] = useState("general_chat");
  const [lastMetadata, setLastMetadata] = useState<Record<string, unknown> | null>(null);
  const [chatError, setChatError] = useState("");

  const transcriptRef = useRef<HTMLDivElement | null>(null);
  const socketRef = useRef<WebSocket | null>(null);
  const reconnectTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const reconnectAttemptsRef = useRef(0);
  // Generation counter: incremented on every cleanup. Each socket closure captures
  // the generation at creation time; if current generation differs, it belongs to a
  // previous effect run and must not trigger state updates or reconnects.
  const generationRef = useRef(0);
  // Stable refs so socket callbacks always see the latest state without re-creating sockets
  const activeIntentRef = useRef(activeIntent);
  const lastMetadataRef = useRef(lastMetadata);
  const accessTokenRef = useRef(accessToken);
  const activeSessionIdRef = useRef(activeSessionId);
  const authorizedFetchRef = useRef(authorizedFetch);
  const MAX_RECONNECT_ATTEMPTS = 5;

  // Keep refs in sync with latest values
  useEffect(() => { activeIntentRef.current = activeIntent; }, [activeIntent]);
  useEffect(() => { lastMetadataRef.current = lastMetadata; }, [lastMetadata]);
  useEffect(() => { accessTokenRef.current = accessToken; }, [accessToken]);
  useEffect(() => { activeSessionIdRef.current = activeSessionId; }, [activeSessionId]);
  useEffect(() => { authorizedFetchRef.current = authorizedFetch; }, [authorizedFetch]);

  // Load messages when session changes
  const fetchMessages = useCallback(async (sessionId: string) => {
    if (!accessTokenRef.current || !sessionId) return;
    const res = await authorizedFetchRef.current(`${getApiBaseUrl()}/chat/sessions/${sessionId}/messages`);
    if (!res.ok) throw new Error("Không thể tải lịch sử hội thoại.");
    setMessages((await res.json()) as ChatMessage[]);
  }, []);

  useEffect(() => {
    if (!activeSessionId) return;
    setChatError("");
    void fetchMessages(activeSessionId).catch((err: unknown) => {
      setChatError(err instanceof Error ? err.message : "Không thể tải lịch sử.");
    });
  }, [activeSessionId, fetchMessages]);

  // Auto-scroll
  useEffect(() => {
    transcriptRef.current?.scrollTo({ top: transcriptRef.current.scrollHeight, behavior: "smooth" });
  }, [messages]);

  const connectSocket = useCallback((sessionId: string) => {
    if (!accessTokenRef.current || !sessionId) return;

    // Cancel any pending reconnect timer
    if (reconnectTimerRef.current) {
      clearTimeout(reconnectTimerRef.current);
      reconnectTimerRef.current = null;
    }

    // Terminate the existing socket without triggering reconnect.
    // Bump generation BEFORE closing so the old socket's onclose (which fires
    // with code 1006 when closed mid-CONNECTING) sees a stale gen and bails.
    const existing = socketRef.current;
    if (existing) {
      generationRef.current += 1;
      existing.onopen = null;
      existing.onmessage = null;
      existing.onerror = null;
      existing.onclose = null;
      if (existing.readyState !== WebSocket.CLOSED) {
        existing.close(1000);
      }
      socketRef.current = null;
    }

    // Snapshot the generation at socket-creation time.
    const myGen = generationRef.current;

    setConnectionStatus("connecting");
    const socket = new WebSocket(
      `${getWsBaseUrl()}/ws/chat/${sessionId}?token=${encodeURIComponent(accessTokenRef.current)}`
    );
    socketRef.current = socket;

    socket.onopen = () => {
      if (generationRef.current !== myGen) { socket.close(1000); return; }
      reconnectAttemptsRef.current = 0;
      setConnectionStatus("connected");
    };

    socket.onmessage = (event) => {
      if (generationRef.current !== myGen) return;
      const payload = JSON.parse(event.data as string) as WsPayload;
      if (payload.type === "intent" && payload.intent) {
        setActiveIntent(payload.intent);
        setIsWaitingFirstChunk(true);
        startTransition(() => {
          setMessages((current) => [
            ...current,
            {
              id: `assistant-${Date.now()}`,
              role: "assistant",
              content: "",
              created_at: new Date().toISOString(),
              intent: payload.intent,
              metadata_json: null,
            },
          ]);
        });
      }
      if (payload.type === "sources") {
        const meta = payload.metadata ?? null;
        setLastMetadata(meta);
        lastMetadataRef.current = meta;
      }
      if (payload.type === "chunk" && payload.content) {
        setIsWaitingFirstChunk(false);
        startTransition(() => {
          setMessages((current) => {
            const next = [...current];
            for (let i = next.length - 1; i >= 0; i--) {
              if (next[i]?.role === "assistant") {
                next[i] = {
                  ...next[i],
                  content: `${next[i]?.content ?? ""}${payload.content}`,
                  intent: payload.intent ?? next[i]?.intent,
                  metadata_json: lastMetadataRef.current,
                };
                return next;
              }
            }
            return current;
          });
        });
      }
      if (payload.type === "done") {
        startTransition(() => {
          setMessages((current) => {
            const next = [...current];
            for (let i = next.length - 1; i >= 0; i--) {
              if (next[i]?.role === "assistant") {
                next[i] = {
                  ...next[i],
                  content: payload.content ?? "",
                  intent: payload.intent ?? next[i]?.intent,
                  metadata_json: lastMetadataRef.current,
                };
                return next;
              }
            }
            return current;
          });
        });
        setIsSending(false);
      }
      if (payload.type === "error") {
        setChatError(payload.content ?? "Đã xảy ra lỗi.");
        setIsSending(false);
        setIsWaitingFirstChunk(false);
      }
    };

    socket.onerror = () => {
      if (generationRef.current !== myGen) return;
      setIsSending(false);
      setConnectionStatus("disconnected");
    };

    socket.onclose = (event) => {
      // Belongs to a previous effect run — discard
      if (generationRef.current !== myGen) return;
      // Intentional or auth-rejected close — do not reconnect
      if (event.code === 1000 || event.code === 1008) {
        setConnectionStatus("disconnected");
        return;
      }
      // Cap reconnect attempts to avoid infinite loops
      if (reconnectAttemptsRef.current >= MAX_RECONNECT_ATTEMPTS) {
        setChatError("Không thể kết nối tới server. Vui lòng tải lại trang.");
        setConnectionStatus("disconnected");
        return;
      }
      reconnectAttemptsRef.current += 1;
      setConnectionStatus("reconnecting");
      const timerGen = myGen;
      reconnectTimerRef.current = setTimeout(() => {
        if (generationRef.current !== timerGen) return;
        connectSocket(sessionId);
      }, 3000);
    };
  }, []);

  useEffect(() => {
    if (!activeSessionId || !accessToken) return;
    reconnectAttemptsRef.current = 0;
    connectSocket(activeSessionId);
    return () => {
      // Bump generation so any in-flight callbacks from the old socket bail
      // immediately, even if they fire after this cleanup returns.
      generationRef.current += 1;
      if (reconnectTimerRef.current) {
        clearTimeout(reconnectTimerRef.current);
        reconnectTimerRef.current = null;
      }
      const socket = socketRef.current;
      if (socket && socket.readyState !== WebSocket.CLOSED) {
        socket.close(1000);
      }
      socketRef.current = null;
    };
  }, [accessToken, activeSessionId, connectSocket]);

  const sendMessage = async (content: string, image?: File) => {
    if (!activeSessionId) { setChatError("Hãy chọn hoặc tạo một hội thoại trước."); return; }
    if (!content.trim() && !image) return;
    if (!socketRef.current || socketRef.current.readyState !== WebSocket.OPEN) {
      setChatError("Kết nối chưa sẵn sàng, vui lòng thử lại.");
      return;
    }
    setChatError("");
    setIsSending(true);
    setLastMetadata(null);
    lastMetadataRef.current = null;
    let imageBase64: string | undefined;
    try {
      if (image) imageBase64 = await readFileAsBase64(image);
    } catch (error) {
      setChatError(error instanceof Error ? error.message : "Không thể đọc ảnh.");
      setIsSending(false);
      return;
    }
    startTransition(() => {
      setMessages((current) => [
        ...current,
        {
          id: `user-${Date.now()}`,
          role: "user",
          content: content.trim() || `Đọc nội dung từ ảnh: ${image?.name ?? "image"}`,
          created_at: new Date().toISOString(),
          metadata_json: image ? { image_name: image.name } : null,
        },
      ]);
    });
    socketRef.current.send(JSON.stringify({
      content: content.trim() || "Phân tích ảnh này giúp tôi.",
      image_base64: imageBase64,
      metadata: image ? { image_name: image.name } : undefined,
    }));
  };

  return {
    messages,
    connectionStatus,
    isSending,
    isWaitingFirstChunk,
    activeIntent,
    lastMetadata,
    chatError,
    setChatError,
    sendMessage,
    transcriptRef,
  };
}
