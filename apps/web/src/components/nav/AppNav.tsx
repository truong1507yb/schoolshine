"use client";

import { useEffect, useState } from "react";
import { useAuth } from "@/context/AuthContext";
import type { ChatSession, ConnectionStatus } from "@/types";

type Props = {
  connectionStatus: ConnectionStatus;
  activeSession: ChatSession | null;
};

export function AppNav({ connectionStatus, activeSession }: Props) {
  const { currentUser, logout } = useAuth();
  const [theme, setTheme] = useState<"light" | "dark">("light");

  useEffect(() => {
    const savedTheme = localStorage.getItem("theme") as "light" | "dark" | null;
    const systemPrefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
    const initialTheme = savedTheme || (systemPrefersDark ? "dark" : "light");
    setTheme(initialTheme);
    document.documentElement.setAttribute("data-theme", initialTheme);
  }, []);

  const toggleTheme = () => {
    const newTheme = theme === "light" ? "dark" : "light";
    setTheme(newTheme);
    document.documentElement.setAttribute("data-theme", newTheme);
    localStorage.setItem("theme", newTheme);
  };

  return (
    <header className="app-nav">
      <div className="nav-brand">
        <span className="brand-logo">✦</span>
        <span>SchoolShine</span>
      </div>
      <div className="nav-center">
        {activeSession ? (
          <span className="nav-session-title">{activeSession.title}</span>
        ) : (
          <span className="nav-session-hint">Chọn hoặc tạo hội thoại</span>
        )}
      </div>
      <div className="nav-right">
        <span className={`conn-badge conn-badge--${connectionStatus}`}>
          {connectionStatus === "connected" ? "Trực tuyến" :
           connectionStatus === "connecting" ? "Đang kết nối..." :
           connectionStatus === "reconnecting" ? "Đang kết nối lại..." :
           "Ngoại tuyến"}
        </span>
        <button
          type="button"
          className="theme-toggle-btn"
          onClick={toggleTheme}
          title={theme === "light" ? "Chuyển sang Chế độ tối" : "Chuyển sang Chế độ sáng"}
        >
          {theme === "light" ? (
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
            </svg>
          ) : (
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="5" />
              <line x1="12" y1="1" x2="12" y2="3" />
              <line x1="12" y1="21" x2="12" y2="23" />
              <line x1="4.22" y1="4.22" x2="5.64" y2="5.64" />
              <line x1="18.36" y1="18.36" x2="19.78" y2="19.78" />
              <line x1="1" y1="12" x2="3" y2="12" />
              <line x1="21" y1="12" x2="23" y2="12" />
              <line x1="4.22" y1="19.78" x2="5.64" y2="18.36" />
              <line x1="18.36" y1="5.64" x2="19.78" y2="4.22" />
            </svg>
          )}
        </button>
        <span className="nav-user">{currentUser?.name}</span>
        <button type="button" className="nav-logout" onClick={logout}>
          Đăng xuất
        </button>
      </div>
    </header>
  );
}
