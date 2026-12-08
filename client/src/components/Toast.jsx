import { useCallback, useEffect, useRef, useState } from "react";
import { LuX } from "react-icons/lu";

/**
 * A small notice at the bottom of the screen, with an optional action (for example "Undo").
 * Returns [toast, show]: render `toast`, then call `show({ text, actionLabel, onAction, duration })`.
 */
export function useToast() {
  const [current, setCurrent] = useState(null);
  const timerRef = useRef(null);

  const hide = useCallback(() => {
    clearTimeout(timerRef.current);
    setCurrent(null);
  }, []);

  const show = useCallback(
    ({ text, actionLabel, onAction, duration = 6000 }) => {
      clearTimeout(timerRef.current);
      setCurrent({ text, actionLabel, onAction, key: Date.now() });
      timerRef.current = setTimeout(hide, duration);
    },
    [hide]
  );

  useEffect(() => () => clearTimeout(timerRef.current), []);

  const toast = (
    <div aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-24 z-50 flex justify-center px-4 sm:bottom-28">
      {current && (
        <div
          key={current.key}
          role="status"
          className="pointer-events-auto flex max-w-md items-center gap-3 rounded-lg border border-line-strong bg-raised py-2 pl-4 pr-1.5 text-sm text-text shadow-[0_12px_32px_-12px_rgba(0,0,0,0.6)]"
        >
          <span className="min-w-0 flex-1">{current.text}</span>
          {current.actionLabel && (
            <button
              type="button"
              className="btn-ghost btn-compact text-amber"
              onClick={() => {
                hide();
                current.onAction?.();
              }}
            >
              {current.actionLabel}
            </button>
          )}
          <button type="button" className="icon-btn size-8 [&_svg]:size-4" onClick={hide} aria-label="Dismiss">
            <LuX />
          </button>
        </div>
      )}
    </div>
  );

  return [toast, show];
}
