export const TOKEN_STORAGE_KEY = "schoolshine-auth";

type StoredTokens = {
  accessToken: string;
  refreshToken: string;
};

export function getStoredTokens(): StoredTokens | null {
  if (typeof window === "undefined") return null;
  const stored = window.localStorage.getItem(TOKEN_STORAGE_KEY);
  if (!stored) return null;
  try {
    const payload = JSON.parse(stored) as Partial<StoredTokens>;
    if (!payload.accessToken || !payload.refreshToken) return null;
    return { accessToken: payload.accessToken, refreshToken: payload.refreshToken };
  } catch {
    window.localStorage.removeItem(TOKEN_STORAGE_KEY);
    return null;
  }
}

export function setStoredTokens(accessToken: string, refreshToken: string): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(TOKEN_STORAGE_KEY, JSON.stringify({ accessToken, refreshToken }));
  document.cookie = "schoolshine-authed=1; path=/; SameSite=Lax; Max-Age=2592000";
}

export function clearStoredTokens(): void {
  if (typeof window === "undefined") return;
  window.localStorage.removeItem(TOKEN_STORAGE_KEY);
  document.cookie = "schoolshine-authed=; path=/; SameSite=Lax; Max-Age=0";
}
