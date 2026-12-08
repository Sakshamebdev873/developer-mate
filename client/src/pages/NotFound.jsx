import { Link } from "react-router-dom";
import Logo from "../components/Logo";

export default function NotFound() {
  return (
    <main className="graph-paper grid min-h-dvh place-items-center px-6">
      <div className="max-w-sm text-center">
        <Logo withName={false} />
        <h1 className="mt-5 text-3xl font-extrabold tracking-tight">This page doesn't exist</h1>
        <p className="mt-2 text-pencil">The link may be old, or the address has a typo.</p>
        <Link to="/" className="btn-ink mt-6">
          Go to the home page
        </Link>
      </div>
    </main>
  );
}
