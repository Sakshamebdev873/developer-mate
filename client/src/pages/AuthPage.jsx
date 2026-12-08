import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { LuEye, LuEyeOff } from "react-icons/lu";
import Logo from "../components/Logo";
import { useAuth } from "../context/AuthContext";
import { errorMessage } from "../lib/api";

const COPY = {
  login: {
    path: "~/login",
    title: "Log in to Dev Mate",
    lead: "Pick up where you left off. Your chats are saved.",
    submit: "Log in",
    busy: "Logging in…",
    switchText: "New here?",
    switchLink: "Create an account",
    switchTo: "/signup",
  },
  signup: {
    path: "~/signup",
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
  const formRef = useRef(null);
  const submitRef = useRef(null);

  // The button is disabled while busy, which drops focus. After an error, put it back so they can retry.
  useEffect(() => {
    if (error && !busy) submitRef.current?.focus();
  }, [error, busy]);

  useEffect(() => {
    document.title = `${copy.title} | Dev Mate`;
    formRef.current?.querySelector("input")?.focus();
  }, [copy.title]);

  const onSubmit = async (e) => {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(e.currentTarget));
    if (isSignup) data.adult = data.adult === "on";
    setError("");
    setBusy(true);
    try {
      await (isSignup ? register(data) : login(data));
      navigate("/chat", { replace: true });
    } catch (err) {
      setError(errorMessage(err));
      setBusy(false);
      // Keep what they typed, except a password the server rejected.
      if (!isSignup && err?.response?.status === 401) {
        const password = formRef.current?.elements.password;
        if (password) password.value = "";
      }
    }
  };

  return (
    <main className="relative flex min-h-dvh flex-col items-center bg-bg px-5 pb-12 pt-12 sm:justify-center sm:py-16">
      <Link
        to="/"
        aria-label="Dev Mate home"
        className="mb-8 rounded-md sm:absolute sm:left-6 sm:top-6 sm:mb-0"
      >
        <Logo />
      </Link>

      <div className="w-full max-w-[400px]">
        <p aria-hidden="true" className="font-mono text-xs text-muted">
          {copy.path}
        </p>
        <h1 className="mt-2 font-mono text-[28px] font-bold leading-tight text-text">{copy.title}</h1>
        <p className="mt-2 text-[15px] text-text-soft">{copy.lead}</p>

        <form ref={formRef} onSubmit={onSubmit} className="mt-8">
          <div className="space-y-4">
            {isSignup && (
              <div>
                <label htmlFor="name" className="field-label">
                  your name
                </label>
                <input id="name" name="name" required autoComplete="name" maxLength={60} className="field" placeholder="Ada" />
              </div>
            )}
            <div>
              <label htmlFor="email" className="field-label">
                email
              </label>
              <input
                id="email"
                name="email"
                type="email"
                required
                autoComplete="email"
                className="field"
                placeholder="you@example.com"
              />
            </div>
            <div>
              <label htmlFor="password" className="field-label">
                password
              </label>
              <div className="relative">
                <input
                  id="password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  required
                  minLength={isSignup ? 8 : undefined}
                  autoComplete={isSignup ? "new-password" : "current-password"}
                  aria-describedby={isSignup ? "password-hint" : undefined}
                  className="field pr-12"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((s) => !s)}
                  className="icon-btn absolute right-1 top-1/2 -translate-y-1/2"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  title={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? <LuEyeOff /> : <LuEye />}
                </button>
              </div>
              {isSignup && (
                <p id="password-hint" className="mt-1.5 text-[13px] text-muted">
                  At least 8 characters.
                </p>
              )}
            </div>
            {isSignup && (
              <div>
                <label htmlFor="adult" className="flex cursor-pointer items-start gap-3 text-[15px] text-text">
                  <input
                    id="adult"
                    name="adult"
                    type="checkbox"
                    required
                    aria-describedby="adult-hint"
                    className="mt-0.5 size-[18px] shrink-0 cursor-pointer accent-amber"
                  />
                  I&apos;m 18 or older
                </label>
                <p id="adult-hint" className="mt-1.5 pl-[30px] text-[13px] text-muted">
                  Dev Mate&apos;s answers come from Google&apos;s Gemini API, which is only for adults.{" "}
                  <Link to="/privacy" className="underline underline-offset-2 hover:text-text">
                    What Dev Mate stores
                  </Link>
                </p>
              </div>
            )}
          </div>

          {error && (
            <p role="alert" className="mt-5 rounded-md border border-alert/30 bg-alert-soft px-3.5 py-2.5 text-sm text-alert">
              {error}
            </p>
          )}

          <button ref={submitRef} type="submit" disabled={busy} className="btn-primary mt-7 w-full">
            {busy ? copy.busy : copy.submit}
          </button>
        </form>

        <p className="mt-6 text-[15px] text-muted">
          {copy.switchText}{" "}
          <Link
            to={copy.switchTo}
            className="text-text underline decoration-amber decoration-1 underline-offset-[3px] transition-colors duration-[120ms] hover:text-amber"
          >
            {copy.switchLink}
          </Link>
        </p>
      </div>
    </main>
  );
}
