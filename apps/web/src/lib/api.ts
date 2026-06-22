import type { AuthResponse, User } from "@/types";

export function getApiBaseUrl(): string {
  return process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:8000/api";
}

export function getWsBaseUrl(): string {
  const configured = process.env.NEXT_PUBLIC_WS_BASE_URL;
  if (configured) return configured;
  if (typeof window === "undefined") return "ws://localhost:8000";
  const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
  return `${protocol}//${window.location.hostname || "localhost"}:8000`;
}

export async function loginRequest(email: string, password: string): Promise<AuthResponse> {
  const res = await fetch(`${getApiBaseUrl()}/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }),
  });
  if (!res.ok) {
    const payload = (await res.json()) as { detail?: string };
    throw new Error(payload.detail ?? "Đăng nhập thất bại.");
  }
  return res.json() as Promise<AuthResponse>;
}

export async function registerRequest(name: string, email: string, password: string): Promise<void> {
  const res = await fetch(`${getApiBaseUrl()}/auth/register`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password, name }),
  });
  if (!res.ok) {
    const payload = (await res.json()) as { detail?: string };
    throw new Error(payload.detail ?? "Đăng ký thất bại.");
  }
}

export async function fetchMeRequest(token: string): Promise<User> {
  const res = await fetch(`${getApiBaseUrl()}/auth/me`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) throw new Error("Không thể lấy thông tin người dùng.");
  return res.json() as Promise<User>;
}
