import { Component } from "react";

/** The full-page message for a crash. Also the router's errorElement: the router catches page errors itself. */
export function CrashPage() {
  return (
    <div role="alert" className="grid min-h-dvh place-items-center bg-bg px-5">
      <div className="max-w-md">
        <p className="font-mono text-[13px] text-alert">error: the page crashed</p>
        <h1 className="mt-3 font-mono text-2xl font-bold text-text">Something broke on this page</h1>
        <p className="mt-2 text-text-soft">Your chats are saved. Reload to carry on.</p>
        <button type="button" className="btn-primary mt-6" onClick={() => window.location.reload()}>
          Reload
        </button>
      </div>
    </div>
  );
}

/**
 * Catches a rendering error so one bad message (or page) doesn't blank the whole app.
 * `fallback` can be a node or a function of (error, reset).
 */
export default class ErrorBoundary extends Component {
  state = { error: null };

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidCatch(error, info) {
    console.error("Rendering failed:", error, info?.componentStack);
  }

  componentDidUpdate(prev) {
    // A new key-like value (another chat, another message) gets a fresh try.
    if (this.state.error && prev.resetKey !== this.props.resetKey) this.setState({ error: null });
  }

  reset = () => this.setState({ error: null });

  render() {
    const { error } = this.state;
    if (!error) return this.props.children;
    const { fallback } = this.props;
    if (typeof fallback === "function") return fallback(error, this.reset);
    if (fallback !== undefined) return fallback;
    return <CrashPage />;
  }
}
