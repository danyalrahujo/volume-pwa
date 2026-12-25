import { useCallback, useEffect, useMemo, useState } from "react";
import {
  DEFAULT_LANGUAGE,
  LANGUAGE_STORAGE_KEY,
  getLocale,
  normalizeLanguage,
  translate
} from "./i18n.js";
import { LanguageContext } from "./useLanguage.js";

function readStoredLanguage() {
  try {
    const saved = window.localStorage.getItem(LANGUAGE_STORAGE_KEY);
    if (saved) {
      return normalizeLanguage(saved);
    }
  } catch {
    // Ignore storage access failures in private contexts.
  }
  return DEFAULT_LANGUAGE;
}

export function LanguageProvider({ children }) {
  const [lang, setLangState] = useState(readStoredLanguage);

  const setLang = useCallback((nextLang) => {
    const normalized = normalizeLanguage(nextLang);
    setLangState(normalized);
    try {
      window.localStorage.setItem(LANGUAGE_STORAGE_KEY, normalized);
    } catch {
      // Ignore storage access failures.
    }
  }, []);

  const toggleLang = useCallback(() => {
    setLangState((current) => {
      const next = current === "it" ? "en" : "it";
      try {
        window.localStorage.setItem(LANGUAGE_STORAGE_KEY, next);
      } catch {
        // Ignore storage access failures.
      }
      return next;
    });
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang;
    document.title = lang === "en" ? "VOLUME — Schedule" : "VOLUME — Orario";
  }, [lang]);

  const value = useMemo(
    () => ({
      lang,
      locale: getLocale(lang),
      setLang,
      toggleLang,
      t: (key, params) => translate(lang, key, params)
    }),
    [lang, setLang, toggleLang]
  );

  return (
    <LanguageContext.Provider value={value}>
      {children}
    </LanguageContext.Provider>
  );
}
