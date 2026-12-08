import { useEffect, useRef, useState } from "react";
import { errorMessage } from "../lib/api";
import ProfileFields from "./ProfileFields";
import { emptyProfile } from "../lib/learning";

/**
 * First-run questions: level, languages, goal. Optional: "Skip" works too, and both are
 * remembered so it shows once. The answers go into Dev Mate's prompt so replies start at the right level.
 */
export default function Onboarding({ user, onSave }) {
  const dialogRef = useRef(null);
  const [profile, setProfile] = useState(() => emptyProfile(user.profile));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const el = dialogRef.current;
    if (el && !el.open) el.showModal();
  }, []);

  const finish = async (withProfile) => {
    setBusy(true);
    setError("");
    try {
      await onSave(withProfile ? { onboarded: true, profile } : { onboarded: true });
    } catch (err) {
      setError(errorMessage(err));
      setBusy(false);
    }
  };

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="onboarding-title"
      onCancel={(e) => {
        e.preventDefault();
        if (!busy) finish(false);
      }}
      className="m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-[560px] overflow-y-auto rounded-lg border border-line-strong bg-surface p-0 text-text shadow-[0_12px_32px_-12px_rgba(0,0,0,0.6)] backdrop:bg-black/70"
    >
      <div className="p-5 sm:p-6">
        <p className="font-mono text-xs text-amber">~/welcome</p>
        <h2 id="onboarding-title" className="mt-2 font-mono text-xl font-bold leading-snug">
          Three quick questions
        </h2>
        <p className="mt-1.5 text-[15px] text-text-soft">So Dev Mate starts at your level. You can change these any time in Settings.</p>
        <div className="mt-6">
          <ProfileFields value={profile} onChange={setProfile} />
        </div>
        {error && (
          <p role="alert" className="mt-4 rounded-md border border-alert/30 bg-alert-soft px-3 py-2 text-sm text-alert">
            {error}
          </p>
        )}
        <div className="mt-7 flex flex-wrap justify-end gap-2">
          <button type="button" className="btn-ghost btn-compact" onClick={() => finish(false)} disabled={busy}>
            Skip for now
          </button>
          <button type="button" className="btn-primary btn-compact" onClick={() => finish(true)} disabled={busy}>
            {busy ? "Saving…" : "Save and start"}
          </button>
        </div>
      </div>
    </dialog>
  );
}
