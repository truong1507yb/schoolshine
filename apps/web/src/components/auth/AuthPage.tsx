"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useRouter } from "next/navigation";
import { type FormEvent, useState } from "react";

import { useAuth } from "@/context/AuthContext";
import type { AuthMode } from "@/types";
import "@/styles/auth.css";

export function AuthPage() {
  const { login, register } = useAuth();
  const router = useRouter();

  const [authMode, setAuthMode] = useState<AuthMode>("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [authError, setAuthError] = useState("");
  const [isAuthenticating, setIsAuthenticating] = useState(false);

  const handleAuthenticate = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setAuthError("");
    setIsAuthenticating(true);
    try {
      if (authMode === "register") {
        await register(name, email, password);
      } else {
        await login(email, password);
      }
      router.replace("/chat");
    } catch (error) {
      setAuthError(error instanceof Error ? error.message : "Không thể xác thực.");
    } finally {
      setIsAuthenticating(false);
    }
  };

  return (
    <main className="auth-screen">
      <div className="auth-orbs">
        <div className="auth-orb auth-orb-1" />
        <div className="auth-orb auth-orb-2" />
        <div className="auth-orb auth-orb-3" />
      </div>

      <motion.div
        className="auth-card"
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
      >
        <div className="auth-card-brand">
          <span className="brand-logo">✦</span>
          <h1>SchoolShine</h1>
          <p>Trợ lý học tập AI của bạn</p>
        </div>

        <div className="auth-tabs">
          <button
            type="button"
            className={authMode === "login" ? "is-active" : ""}
            onClick={() => { setAuthMode("login"); setAuthError(""); }}
            style={{ position: "relative" }}
          >
            Đăng nhập
            {authMode === "login" && (
              <motion.div
                className="auth-tabs-slider"
                layoutId="activeAuthTab"
                style={{ bottom: 0, left: 0, right: 0, height: "2px", position: "absolute" }}
              />
            )}
          </button>
          <button
            type="button"
            className={authMode === "register" ? "is-active" : ""}
            onClick={() => { setAuthMode("register"); setAuthError(""); }}
            style={{ position: "relative" }}
          >
            Tạo tài khoản
            {authMode === "register" && (
              <motion.div
                className="auth-tabs-slider"
                layoutId="activeAuthTab"
                style={{ bottom: 0, left: 0, right: 0, height: "2px", position: "absolute" }}
              />
            )}
          </button>
        </div>

        <form className="auth-card-form" onSubmit={handleAuthenticate}>
          <AnimatePresence mode="wait">
            {authMode === "register" && (
              <motion.label
                key="name"
                initial={{ opacity: 0, height: 0, marginBottom: -10 }}
                animate={{ opacity: 1, height: "auto", marginBottom: 0 }}
                exit={{ opacity: 0, height: 0, marginBottom: -10 }}
                transition={{ duration: 0.25, ease: "easeInOut" }}
                style={{ overflow: "hidden", display: "grid" }}
              >
                <span>Họ tên</span>
                <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Nguyễn Văn A" required />
              </motion.label>
            )}
          </AnimatePresence>

          <label>
            <span>Email</span>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="example@email.com"
              required
            />
          </label>

          <label>
            <span>Mật khẩu</span>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Tối thiểu 8 ký tự"
              required
              minLength={8}
            />
          </label>

          {authError ? <p className="auth-error">{authError}</p> : null}

          <button className="auth-submit" type="submit" disabled={isAuthenticating}>
            {isAuthenticating && <span className="spinner" />}
            {isAuthenticating ? "Đang xử lý..." : authMode === "login" ? "Đăng nhập" : "Tạo tài khoản"}
          </button>
        </form>
      </motion.div>
    </main>
  );
}
