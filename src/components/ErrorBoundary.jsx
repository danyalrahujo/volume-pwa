import React from "react";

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
      return (
        <main className="section-content">
          <div className="empty-panel">
            <h3>Qualcosa è andato storto</h3>
            <p>
              Questa sezione non si è caricata correttamente. I tuoi dati
              non sono stati modificati.
            </p>
            <button
              className="primary-button"
              onClick={() => window.location.reload()}
            >
              Ricarica la pagina
            </button>
          </div>
        </main>
      );
    }

    return this.props.children;
  }
}
