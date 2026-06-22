export type AuthMode = "login" | "register";
export type MessageRole = "user" | "assistant";
export type WsMessageType = "chunk" | "done" | "error" | "intent" | "sources";
export type ConnectionStatus = "disconnected" | "connecting" | "connected" | "reconnecting";

export type AuthResponse = {
  access_token: string;
  refresh_token: string;
  token_type: string;
};

export type User = {
  id: string;
  email: string;
  name: string;
  created_at: string;
};

export type ChatSession = {
  id: string;
  title: string;
  created_at: string;
  updated_at: string;
};

export type ChatMessage = {
  id: string;
  role: MessageRole;
  content: string;
  intent?: string | null;
  metadata_json?: Record<string, unknown> | null;
  created_at: string;
};

export type RagDocument = {
  id: string;
  filename: string;
  content_type: string;
  chunk_count: number;
  created_at: string;
};

export type WsPayload = {
  type: WsMessageType;
  content?: string | null;
  intent?: string | null;
  metadata?: Record<string, unknown> | null;
};

export type QuizCard = {
  question: string;
  options: string[];
  answer: string;
  explanation: string;
};

export type QuizData = {
  title: string;
  cards: QuizCard[];
};

export type QuickAction = {
  label: string;
  prompt: string;
};
