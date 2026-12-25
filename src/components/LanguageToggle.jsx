import { useLanguage } from "../lib/useLanguage.js";

export default function LanguageToggle({ className = "" }) {
  const { lang, setLang, t } = useLanguage();

  return (
    <div
      className={`lang-toggle ${className}`.trim()}
      role="group"
      aria-label={t("common.languageSelector")}
    >
      <button
        type="button"
        className={lang === "it" ? "lang-toggle-btn active" : "lang-toggle-btn"}
        aria-pressed={lang === "it"}
        onClick={() => setLang("it")}
      >
        IT
      </button>
      <button
        type="button"
        className={lang === "en" ? "lang-toggle-btn active" : "lang-toggle-btn"}
        aria-pressed={lang === "en"}
        onClick={() => setLang("en")}
      >
        EN
      </button>
    </div>
  );
}
