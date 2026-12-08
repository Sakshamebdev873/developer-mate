import { useEffect } from "react";
import { Link, useLocation } from "react-router-dom";
import Logo from "../components/Logo";
import { useAuth } from "../context/AuthContext";

export default function NotFound() {
  const { pathname } = useLocation();
  const { user } = useAuth();

  useEffect(() => {
    document.title = "Page not found | Dev Mate";
  }, []);

  return (
    <main className="grid min-h-dvh place-items-center bg-bg px-5 py-12">
      <div className="w-full max-w-[420px]">
        <Logo withName={false} size="lg" />
        <p className="mt-6 font-mono text-[13px]">
          <span className="block text-amber">error: no route matches</span>
          <span className="block truncate text-muted" title={pathname}>
            {pathname}
          </span>
        </p>
        <h1 className="mt-6 font-mono text-[28px] font-bold leading-tight text-text">This page doesn&apos;t exist</h1>
        <p className="mt-2 text-text-soft">The link may be old, or the address has a typo.</p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Link to="/" className="btn-primary">
            Go to the home page
          </Link>
          {user && (
            <Link to="/chat" className="btn-secondary">
              Open your chats
            </Link>
          )}
        </div>
      </div>
    </main>
  );
}
