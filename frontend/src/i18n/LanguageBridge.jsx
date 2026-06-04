// Bridges BusinessContext.business.language -> LanguageContext on load.
// Mount inside <LanguageProvider> + <BusinessProvider>.
import { useEffect } from "react";
import { useBusiness } from "../context/BusinessContext";
import { useLang } from "./LanguageContext";

export default function LanguageBridge() {
  const { business } = useBusiness();
  const { lang, setLanguage, languages } = useLang();

  useEffect(() => {
    if (!business || !business.language) return;
    if (business.language === lang) return;
    if (!languages.some((l) => l.code === business.language)) return;
    setLanguage(business.language);
  }, [business, lang, setLanguage, languages]);

  return null;
}
