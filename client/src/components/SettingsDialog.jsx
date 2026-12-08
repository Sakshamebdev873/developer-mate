import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { LuDownload, LuLogOut, LuX } from "react-icons/lu";
import { api, errorMessage } from "../lib/api";
import { downloadText } from "../lib/exportChat";
import { useAuth } from "../context/AuthContext";
import ProfileFields from "./ProfileFields";
import { emptyProfile } from "../lib/learning";

function Section({ title, children }) {
  return (
    <section className="border-t border-line pt-5">
      <h3 className="mb-4 font-mono text-sm font-bold text-text">{title}</h3>
      {children}
    </section>
  );
}

function Status({ state }) {
  if (!state) return null;
  return (
    <p
      role={state.error ? "alert" : "status"}
      className={`mt-3 text-sm ${state.error ? "rounded-md border border-alert/30 bg-alert-soft px-3 py-2 text-alert" : "text-care"}`}
    >
      {state.text}
    </p>
  );
}

/** Settings: profile, password, data export, sessions, delete account. */
export default function SettingsDialog({ onClose, usage }) {
  const { user, updateMe, changePassword, logoutEverywhere, deleteAccount } = useAuth();
  const dialogRef = useRef(null);
  const [name, setName] = useState(user.name);
  const [profile, setProfile] = useState(() => emptyProfile(user.profile));
  const [profileState, setProfileState] = useState(null);
  const [passwordState, setPasswordState] = useState(null);
  const [deleteState, setDeleteState] = useState(null);
  const [busy, setBusy] = useState("");

  useEffect(() => {
    const el = dialogRef.current;
    if (el && !el.open) el.showModal();
  }, []);

  const act = async (key, fn, setState) => {
    setBusy(key);
    setState?.(null);
    try {
      const text = await fn();
      if (text) setState?.({ text });
    } catch (err) {
      setState?.({ error: true, text: errorMessage(err) });
    } finally {
      setBusy("");
    }
  };

  const saveProfile = (e) => {
    e.preventDefault();
    act("profile", async () => {
      await updateMe({ name, profile, onboarded: true });
      return "Saved. Dev Mate will use this from your next message.";
    }, setProfileState);
  };

  const savePassword = (e) => {
    e.preventDefault();
    const form = e.currentTarget;
    const { current, next } = Object.fromEntries(new FormData(form));
    act("password", async () => {
      const msg = await changePassword(current, next);
      form.reset();
      return msg;
    }, setPasswordState);
  };

  const exportData = () =>
    act("export", async () => {
      const { data } = await api.get("/auth/export");
      downloadText(JSON.stringify(data, null, 2), `dev-mate-export-${new Date().toISOString().slice(0, 10)}.json`, "application/json");
    });

  const removeAccount = (e) => {
    e.preventDefault();
    const { password } = Object.fromEntries(new FormData(e.currentTarget));
    act("delete", () => deleteAccount(password), setDeleteState);
  };

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="settings-title"
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      className="m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-[600px] overflow-y-auto rounded-lg border border-line-strong bg-surface p-0 text-text shadow-[0_12px_32px_-12px_rgba(0,0,0,0.6)] backdrop:bg-black/70"
    >
      <div className="p-5 sm:p-6">
        <div className="mb-5 flex items-center justify-between">
          <h2 id="settings-title" className="font-mono text-xl font-bold">
            Settings
          </h2>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close settings">
            <LuX />
          </button>
        </div>

        <div className="space-y-6">
          <Section title="About you">
            <form onSubmit={saveProfile}>
              <label htmlFor="settings-name" className="field-label">
                Name
              </label>
              <input id="settings-name" className="field mb-5" maxLength={60} required value={name} onChange={(e) => setName(e.target.value)} />
              <ProfileFields value={profile} onChange={setProfile} />
              <button type="submit" className="btn-primary btn-compact mt-5" disabled={busy === "profile"}>
                {busy === "profile" ? "Saving…" : "Save"}
              </button>
              <Status state={profileState} />
            </form>
          </Section>

          <Section title="Password">
            <form onSubmit={savePassword} className="grid gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="pw-current" className="field-label">
                  Current password
                </label>
                <input id="pw-current" name="current" type="password" autoComplete="current-password" required className="field" />
              </div>
              <div>
                <label htmlFor="pw-next" className="field-label">
                  New password (8+ characters)
                </label>
                <input id="pw-next" name="next" type="password" autoComplete="new-password" minLength={8} required className="field" />
              </div>
              <div className="sm:col-span-2">
                <button type="submit" className="btn-secondary btn-compact" disabled={busy === "password"}>
                  {busy === "password" ? "Changing…" : "Change password"}
                </button>
                <p className="mt-1.5 text-[13px] text-muted">This logs you out on your other devices.</p>
                <Status state={passwordState} />
              </div>
            </form>
          </Section>

          <Section title="Your data">
            {usage?.limit != null && (
              <p className="mb-3 text-[15px] text-text-soft">
                You&apos;ve sent {usage.used} of today&apos;s {usage.limit} messages. They reset at midnight UTC.
              </p>
            )}
            <p className="mb-3 text-[15px] text-text-soft">
              Your messages are sent to Google&apos;s Gemini API to write replies.{" "}
              <Link to="/privacy" className="text-amber underline underline-offset-2" target="_blank">
                What Dev Mate stores
              </Link>
              .
            </p>
            <div className="flex flex-wrap gap-2">
              <button type="button" className="btn-secondary btn-compact" onClick={exportData} disabled={busy === "export"}>
                <LuDownload aria-hidden="true" className="size-4" /> {busy === "export" ? "Preparing…" : "Download all my data"}
              </button>
              <button type="button" className="btn-secondary btn-compact" onClick={() => act("logout-all", logoutEverywhere)} disabled={busy === "logout-all"}>
                <LuLogOut aria-hidden="true" className="size-4" /> Log out everywhere
              </button>
            </div>
          </Section>

          <Section title="Delete account">
            <form onSubmit={removeAccount}>
              <p className="mb-3 text-[15px] text-text-soft">Your account and every chat are deleted for good. Enter your password to confirm.</p>
              <div className="flex flex-wrap items-end gap-2">
                <div className="min-w-0 flex-1">
                  <label htmlFor="delete-password" className="field-label">
                    Password
                  </label>
                  <input id="delete-password" name="password" type="password" autoComplete="current-password" required className="field" />
                </div>
                <button type="submit" className="btn-danger-fill" disabled={busy === "delete"}>
                  {busy === "delete" ? "Deleting…" : "Delete my account"}
                </button>
              </div>
              <Status state={deleteState} />
            </form>
          </Section>
        </div>
      </div>
    </dialog>
  );
}
