"use client";

import { createContext, useContext, useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";

import { fetchMeRequest, getApiBaseUrl, loginRequest, registerRequest } from "@/lib/api";
import { clearStoredTokens, getStoredTokens, setStoredTokens } from "@/lib/auth";
import type { AuthResponse, User } from "@/types";

type AuthContextValue = {
  currentUser: User | null;
  accessToken: string;
  isAuthenticated: boolean;
  login(email: string, password: string): Promise<void>;
  register(name: string, email: string, password: string): Promise<void>;
  logout(): void;
  refreshAccessToken(): Promise<string>;
  authorizedFetch(input: string, init?: RequestInit, retry?: boolean): Promise<Response>;
  initializedForTokenRef: React.MutableRefObject<string | null>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [accessToken, setAccessToken] = useState("");
  const [refreshToken, setRefreshToken] = useState("");
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const initializedForTokenRef = useRef<string | null>(null);

  // Restore tokens from localStorage on mount and fetch user profile
  useEffect(() => {
    const stored = getStoredTokens();
    if (!stored) return;
    setAccessToken(stored.accessToken);
    setRefreshToken(stored.refreshToken);
    fetchMeRequest(stored.accessToken)
      .then(setCurrentUser)
      .catch(() => {
        // Token expired or invalid — clear it so the user is redirected to login
        clearStoredTokens();
        setAccessToken("");
        setRefreshToken("");
      });
  }, []);

  // Persist tokens whenever they change
  useEffect(() => {
    if (!accessToken && !refreshToken) {
      clearStoredTokens();
      return;
    }
    if (accessToken && refreshToken) {
      setStoredTokens(accessToken, refreshToken);
    }
  }, [accessToken, refreshToken]);

  const refreshAccessToken = async (): Promise<string> => {
    if (!refreshToken) throw new Error("Phiên đăng nhập đã hết. Hãy đăng nhập lại.");
    const res = await fetch(`${getApiBaseUrl()}/auth/refresh`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ refresh_token: refreshToken }),
    });
    if (!res.ok) {
      setAccessToken(""); setRefreshToken(""); setCurrentUser(null);
      clearStoredTokens();
      throw new Error("Không thể làm mới phiên đăng nhập.");
    }
    const tokens = (await res.json()) as AuthResponse;
    setAccessToken(tokens.access_token);
    setRefreshToken(tokens.refresh_token);
    return tokens.access_token;
  };

  const authorizedFetch = async (input: string, init?: RequestInit, retry = true): Promise<Response> => {
    if (!accessToken) throw new Error("Cần đăng nhập trước.");
    const headers = new Headers(init?.headers);
    headers.set("Authorization", `Bearer ${accessToken}`);
    const res = await fetch(input, { ...init, headers });
    if (res.status === 401 && retry) {
      const next = await refreshAccessToken();
      const retryHeaders = new Headers(init?.headers);
      retryHeaders.set("Authorization", `Bearer ${next}`);
      return fetch(input, { ...init, headers: retryHeaders });
    }
    return res;
  };

  const login = async (email: string, password: string): Promise<void> => {
    const tokens = await loginRequest(email, password);
    setAccessToken(tokens.access_token);
    setRefreshToken(tokens.refresh_token);
    setStoredTokens(tokens.access_token, tokens.refresh_token);
    const user = await fetchMeRequest(tokens.access_token);
    setCurrentUser(user);
  };

  const register = async (name: string, email: string, password: string): Promise<void> => {
    await registerRequest(name, email, password);
    await login(email, password);
  };

  const logout = (): void => {
    initializedForTokenRef.current = null;
    setAccessToken(""); setRefreshToken(""); setCurrentUser(null);
    clearStoredTokens();
  };

  return (
    <AuthContext.Provider value={{
      currentUser,
      accessToken,
      isAuthenticated: !!currentUser && !!accessToken,
      login,
      register,
      logout,
      refreshAccessToken,
      authorizedFetch,
      initializedForTokenRef,
    }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
