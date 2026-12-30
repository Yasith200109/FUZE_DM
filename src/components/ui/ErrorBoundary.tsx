import { Component, type ErrorInfo, type ReactNode } from "react";

type Props = { children: ReactNode };
type State = { hasError: boolean };

export class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false };

  static getDerivedStateFromError(): State {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    // Keep diagnostics local; the frontend does not send crash reports.
    console.error("FUZE workspace render error", error, info.componentStack);
  }

  render() {
    if (this.state.hasError) {
      return (
        <main className="app-error-fallback" role="alert" aria-live="assertive">
          <section className="app-error-card">
            <span className="app-error-mark" aria-hidden="true">!</span>
            <p className="app-error-eyebrow">WORKSPACE RECOVERY</p>
            <h1>FUZE hit an unexpected problem.</h1>
            <p className="app-error-copy">Your saved preview data has not been cleared. Reload the workspace to try again.</p>
            <button type="button" onClick={() => window.location.reload()}>Reload FUZE</button>
          </section>
        </main>
      );
    }
    return this.props.children;
  }
}
