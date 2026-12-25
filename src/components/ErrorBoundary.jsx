import React from "react";
import { DEFAULT_LANGUAGE, LANGUAGE_STORAGE_KEY, translate } from "../lib/i18n.js";

function currentLanguage() {
  try {
    return window.localStorage.getItem(LANGUAGE_STORAGE_KEY) || DEFAULT_LANGUAGE;
  } catch {
    return DEFAULT_LANGUAGE;
  }
}

/**
 * Keeps a crash in one tab from blanking the whole app.
 * Rendered with key={activeTab} so switching tabs resets it.
 */
export default class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error, info) {
    console.error("View crashed:", error, info);
  }

  render() {
    if (this.state.hasError) {
      const lang = currentLanguage();
      return (
        <main className="section-content">
          <div className="empty-panel">
            <h3>{translate(lang, "errorBoundary.title")}</h3>
            <p>{translate(lang, "errorBoundary.body")}</p>
            <button
              className="primary-button"
              onClick={() => window.location.reload()}
            >
              {translate(lang, "errorBoundary.reload")}
            </button>
          </div>
        </main>
      );
    }

    return this.props.children;
  }
}
