import { createContext, useContext, useEffect, useState, useCallback } from "react";
import { api } from "../lib/api";
import { useAuth } from "./AuthContext";

const BusinessContext = createContext(null);

export function BusinessProvider({ children }) {
  const { user, ready } = useAuth();
  // null while loading; false = no profile yet (needs onboarding); object = ready
  const [business, setBusiness] = useState(null);
  const [bizReady, setBizReady] = useState(false);

  const refresh = useCallback(async () => {
    if (!user) {
      setBusiness(null);
      setBizReady(true);
      return;
    }
    try {
      const { data } = await api.get("/business");
      setBusiness(data || false);
    } catch (e) {
      setBusiness(false);
    } finally {
      setBizReady(true);
    }
  }, [user]);

  useEffect(() => {
    if (!ready) return;
    if (!user) {
      setBusiness(null);
      setBizReady(true);
      return;
    }
    setBizReady(false);
    refresh();
  }, [user, ready, refresh]);

  const save = async (payload) => {
    const { data } = await api.put("/business", payload);
    setBusiness(data);
    return data;
  };

  return (
    <BusinessContext.Provider value={{ business, bizReady, save, refresh }}>
      {children}
    </BusinessContext.Provider>
  );
}

export function useBusiness() {
  return useContext(BusinessContext);
}
