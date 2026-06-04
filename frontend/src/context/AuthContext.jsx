import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { api } from "../lib/api";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  // null = still loading; false = not authenticated; object = authenticated user
  const [user, setUser] = useState(null);
  const [ready, setReady] = useState(false);

  // Bootstrap: ask the server who we are. The httpOnly cookie (if any) rides along.
  useEffect(() => {
    let cancelled = false;
    api.get("/auth/me")
      .then((r) => { if (!cancelled) setUser(r.data); })
      .catch((err) => {
        if (cancelled) return;
        if (err?.response?.status !== 401) {
          console.warn("[auth] /auth/me failed:", err?.message || err);
        }
        setUser(false);
      })
      .finally(() => { if (!cancelled) setReady(true); });
    return () => { cancelled = true; };
  }, []);

  const login = useCallback(async (email, password) => {
    // Server sets the httpOnly access_token cookie via Set-Cookie.
    const { data } = await api.post("/auth/login", { email, password });
    setUser(data.user);
    return data.user;
  }, []);

  const logout = useCallback(async () => {
    try {
      await api.post("/auth/logout");
    } catch (e) {
      console.warn("[auth] logout request failed:", e?.message || e);
    }
    setUser(false);
  }, []);

  const refreshUser = useCallback(async () => {
    try {
      const { data } = await api.get("/auth/me");
      setUser(data);
    } catch (err) {
      if (err?.response?.status === 401) setUser(false);
    }
  }, []);

  // useMemo prevents every consumer from re-rendering on unrelated parent re-renders.
  const value = useMemo(
    () => ({ user, ready, login, logout, refreshUser }),
    [user, ready, login, logout, refreshUser]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  return useContext(AuthContext);
}
