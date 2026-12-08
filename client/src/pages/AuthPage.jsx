import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { LuEye, LuEyeOff } from "react-icons/lu";
import Logo from "../components/Logo";
import { useAuth } from "../context/AuthContext";
import { errorMessage } from "../lib/api";

const COPY = {
  login: {
    title: "Log in to Dev Mate",
    lead: "Pick up where you left off. Your chats are saved.",
    submit: "Log in",
    busy: "Logging in…",
    switchText: "New here?",
    switchLink: "Create an account",
    switchTo: "/signup",
  },
  signup: {
    title: "Create your account",
    lead: "Free to use. Your chats are saved so you can come back to them.",
    submit: "Create account",
    busy: "Creating account…",
    switchText: "Already have an account?",
    switchLink: "Log in",
    switchTo: "/login",
  },
};

export default function AuthPage({ mode }) {
  const copy = COPY[mode];
  const isSignup = mode === "signup";
  const { login, register } = useAuth();
  const navigate = useNavigate();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const onSubmit = async (e) => {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(e.currentTarget));
    setError("");
    setBusy(true);
    try {
      await (isSignup ? register(data) : login(data));
      navigate("/chat", { replace: true });
    } catch (err) {
      setError(errorMessage(err));
      setBusy(false);
    }
  };

  return (
    <main className="graph-paper flex min-h-dvh flex-col items-center justify-center px-5 py-10">
      <Link to="/" aria-label="Dev Mate home" className="mb-8">
        <Logo />
      </Link>
      <div className="w-full max-w-[25rem] rounded-2xl border border-line bg-sheet p-7 shadow-[0_24px_48px_-28px_rgba(23,38,74,0.3)] sm:p-8">
        <h1 className="text-2xl font-extrabold tracking-tight">{copy.title}</h1>
        <p className="mt-1.5 text-[15px] text-pencil">{copy.lead}</p>

        <form onSubmit={onSubmit} className="mt-7 space-y-4">
          {isSignup && (
            <label className="block">
              <span className="mb-1.5 block text-sm font-semibold">Your name</span>
              <input name="name" required autoComplete="name" maxLength={60} className="field" placeholder="Ada" />
            </label>
          )}
          <label className="block">
            <span className="mb-1.5 block text-sm font-semibold">Email</span>
            <input
              name="email"
              type="email"
              required
              autoComplete="email"
              className="field"
              placeholder="you@example.com"
            />
          </label>
          <div>
            <label htmlFor="password" className="mb-1.5 block text-sm font-semibold">
              Password
            </label>
            <div className="relative">
              <input
                id="password"
                name="password"
                type={showPassword ? "text" : "password"}
                required
                minLength={isSignup ? 8 : undefined}
                autoComplete={isSignup ? "new-password" : "current-password"}
                className="field pr-11"
              />
              <button
                type="button"
                onClick={() => setShowPassword((s) => !s)}
                className="icon-btn absolute right-1.5 top-1/2 -translate-y-1/2"
                aria-label={showPassword ? "Hide password" : "Show password"}
              >
                {showPassword ? <LuEyeOff /> : <LuEye />}
              </button>
            </div>
            {isSignup && <p className="mt-1.5 text-[13px] text-pencil">At least 8 characters.</p>}
          </div>

          {error && (
            <p role="alert" className="rounded-lg bg-alert-soft px-3 py-2 text-sm text-alert">
              {error}
            </p>
          )}

          <button type="submit" disabled={busy} className="btn-marker w-full py-3">
            {busy ? copy.busy : copy.submit}
          </button>
        </form>
      </div>
      <p className="mt-6 text-[15px] text-pencil">
        {copy.switchText}{" "}
        <Link to={copy.switchTo} className="font-semibold text-ink underline decoration-marker-deep decoration-2 underline-offset-2">
          {copy.switchLink}
        </Link>
      </p>
    </main>
  );
}
