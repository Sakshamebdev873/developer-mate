import { useEffect, useRef, useState } from "react";
import { errorMessage } from "../lib/api";

/**
 * Shown once to accounts made before the 18+ age gate. Dev Mate runs on Google's Gemini API,
 * whose terms allow adults only, so chatting stays blocked (on the server too) until they confirm.
 * It can't be dismissed: the only ways out are confirming or logging out.
 */
export default function AgeGate({ onConfirm, onLogout }) {
  const dialogRef = useRef(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const el = dialogRef.current;
    if (el && !el.open) el.showModal();
  }, []);

  const confirm = async () => {
    setBusy(true);
    setError("");
    try {
      await onConfirm();
    } catch (err) {
      setError(errorMessage(err));
      setBusy(false);
    }
  };

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="age-title"
      aria-describedby="age-body"
      onCancel={(e) => e.preventDefault()}
      className="m-auto w-[calc(100%-2.5rem)] max-w-[420px] rounded-lg border border-line-strong bg-surface p-0 text-text shadow-[0_12px_32px_-12px_rgba(0,0,0,0.6)] backdrop:bg-black/70"
    >
      <div className="p-5">
        <h2 id="age-title" className="font-mono text-lg font-bold leading-snug">
          Dev Mate is for people 18 and over
        </h2>
        <p id="age-body" className="mt-2 text-[15px] text-text-soft">
          Dev Mate&apos;s answers come from Google&apos;s Gemini API, which is only for adults. Confirm your age to keep
          using your chats.
        </p>
        {error && (
          <p role="alert" className="mt-4 rounded-md border border-alert/30 bg-alert-soft px-3 py-2 text-sm text-alert">
            {error}
          </p>
        )}
        <div className="mt-6 flex flex-wrap justify-end gap-2">
          <button type="button" className="btn-secondary btn-compact" onClick={onLogout} disabled={busy}>
            I&apos;m under 18, log out
          </button>
          <button type="button" autoFocus className="btn-primary btn-compact" onClick={confirm} disabled={busy}>
            {busy ? "Saving…" : "I'm 18 or older"}
          </button>
        </div>
      </div>
    </dialog>
  );
}
