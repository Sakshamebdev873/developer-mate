import { useCallback, useEffect, useRef, useState } from "react";

/**
 * Replaces window.confirm / window.alert with a small modal.
 * Returns [dialog, ask]: render `dialog`, then `await ask({ title, body, confirmLabel })` → true / false.
 * Pass `confirmLabel: null` for a notice with a single OK button.
 */
export function useConfirm() {
  const [request, setRequest] = useState(null); // { title, body, confirmLabel, resolve }
  const dialogRef = useRef(null);
  const returnFocusRef = useRef(null);

  const ask = useCallback(
    ({ title, body, confirmLabel = "Delete" }) =>
      new Promise((resolve) => {
        returnFocusRef.current = document.activeElement;
        setRequest({ title, body, confirmLabel, resolve });
      }),
    []
  );

  useEffect(() => {
    const el = dialogRef.current;
    if (request && el && !el.open) el.showModal();
  }, [request]);

  const close = (result) => {
    request?.resolve(result);
    dialogRef.current?.close();
    setRequest(null);
    // Menus unmount their items, so fall back to the body if the old focus target is gone.
    const target = returnFocusRef.current;
    if (target?.isConnected) target.focus();
  };

  const dialog = request ? (
    <dialog
      ref={dialogRef}
      aria-labelledby="confirm-title"
      aria-describedby="confirm-body"
      onCancel={(e) => {
        e.preventDefault();
        close(false);
      }}
      onClick={(e) => e.target === e.currentTarget && close(false)}
      className="m-auto w-[calc(100%-2.5rem)] max-w-[400px] rounded-lg border border-line-strong bg-surface p-0 text-text shadow-[0_12px_32px_-12px_rgba(0,0,0,0.6)] backdrop:bg-black/60"
    >
      <div className="p-5">
        <h2 id="confirm-title" className="font-mono text-lg font-bold leading-snug">
          {request.title}
        </h2>
        <p id="confirm-body" className="mt-2 text-[15px] text-text-soft">
          {request.body}
        </p>
        <div className="mt-6 flex justify-end gap-2">
          {request.confirmLabel ? (
            <>
              {/* Focus starts on Cancel, so a stray Enter never deletes anything. */}
              <button type="button" autoFocus className="btn-secondary btn-compact" onClick={() => close(false)}>
                Cancel
              </button>
              <button type="button" className="btn-danger-fill btn-compact" onClick={() => close(true)}>
                {request.confirmLabel}
              </button>
            </>
          ) : (
            <button type="button" autoFocus className="btn-secondary btn-compact" onClick={() => close(true)}>
              OK
            </button>
          )}
        </div>
      </div>
    </dialog>
  ) : null;

  return [dialog, ask];
}
