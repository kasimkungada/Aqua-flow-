import { createContext, useContext, useEffect, useState, useCallback } from "react";
import { translate, LANGUAGES, RTL_LANGUAGES } from "./translations";

const LanguageContext = createContext(null);
const STORAGE_KEY = "aquaflow_lang";

function readStoredLang() {
  try {
    const v = localStorage.getItem(STORAGE_KEY);
    if (v && LANGUAGES.some((l) => l.code === v)) return v;
  } catch (e) {
    console.warn("[i18n] localStorage read failed:", e);
  }
  return "en";
}

export function LanguageProvider({ children }) {
  const [lang, setLangState] = useState(readStoredLang);

  // Apply <html lang> + dir for RTL languages globally.
  useEffect(() => {
    const html = document.documentElement;
    html.setAttribute("lang", lang);
    html.setAttribute("dir", RTL_LANGUAGES.includes(lang) ? "rtl" : "ltr");
  }, [lang]);

  const setLanguage = useCallback((code) => {
    if (!LANGUAGES.some((l) => l.code === code)) return;
    setLangState(code);
    try { localStorage.setItem(STORAGE_KEY, code); } catch (e) {
      console.warn("[i18n] localStorage write failed:", e);
    }
  }, []);

  const t = useCallback((key) => translate(key, lang), [lang]);
  const isRTL = RTL_LANGUAGES.includes(lang);

  return (
    <LanguageContext.Provider value={{ lang, setLanguage, t, isRTL, languages: LANGUAGES }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLang() {
  const ctx = useContext(LanguageContext);
  if (!ctx) throw new Error("useLang must be used inside LanguageProvider");
  return ctx;
}

// Convenience hook
export function useT() {
  return useContext(LanguageContext).t;
}
