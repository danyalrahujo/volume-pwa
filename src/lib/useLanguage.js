import { createContext, useContext } from "react";
import { DEFAULT_LANGUAGE, getLocale, translate } from "./i18n.js";

export const LanguageContext = createContext({
  lang: DEFAULT_LANGUAGE,
  locale: getLocale(DEFAULT_LANGUAGE),
  setLang: () => {},
  toggleLang: () => {},
  t: (key, params) => translate(DEFAULT_LANGUAGE, key, params)
});

export function useLanguage() {
  return useContext(LanguageContext);
}
