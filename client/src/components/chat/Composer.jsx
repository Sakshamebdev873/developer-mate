import { forwardRef, useImperativeHandle, useLayoutEffect, useRef, useState } from "react";
import { LuArrowUp, LuSquare } from "react-icons/lu";
import { MODES, modeById } from "../../lib/modes";

const MAX_LENGTH = 12000;

/** Message box with a mode switcher. Enter sends, Shift+Enter adds a new line. */
const Composer = forwardRef(function Composer({ mode, onModeChange, onSend, onStop, streaming }, ref) {
  const [text, setText] = useState("");
  const textareaRef = useRef(null);

  useImperativeHandle(ref, () => ({
    fill(value) {
      setText(value);
      requestAnimationFrame(() => {
        const el = textareaRef.current;
        el?.focus();
        el?.setSelectionRange(value.length, value.length);
      });
    },
    focus: () => textareaRef.current?.focus(),
  }));

  // Grow with the text, up to a limit.
  useLayoutEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 260)}px`;
  }, [text]);

  const trimmed = text.trim();
  const tooLong = text.length > MAX_LENGTH;
  const canSend = !streaming && trimmed && !tooLong;

  const submit = () => {
    if (!canSend) return;
    onSend(trimmed);
    setText("");
  };

  return (
    <div className="rounded-2xl border border-line bg-sheet shadow-[0_12px_32px_-18px_rgba(23,38,74,0.35)] focus-within:border-ink">
      <label htmlFor="composer" className="sr-only">
        Message Dev Mate
      </label>
      <textarea
        id="composer"
        ref={textareaRef}
        rows={1}
        value={text}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
            e.preventDefault();
            submit();
          }
        }}
        placeholder={modeById(mode).placeholder}
        className="thin-scroll block max-h-[260px] w-full resize-none bg-transparent px-4 pt-3.5 text-[15.5px] leading-relaxed placeholder:text-pencil/80 focus:outline-none"
      />
      <div className="flex items-center gap-2 px-2.5 pb-2.5 pt-1.5">
        <div role="radiogroup" aria-label="Kind of help" className="flex min-w-0 flex-1 gap-1 overflow-x-auto thin-scroll">
          {MODES.map(({ id, label, icon: Icon, hint }) => {
            const active = id === mode;
            return (
              <button
                key={id}
                type="button"
                role="radio"
                aria-checked={active}
                title={hint}
                onClick={() => onModeChange(id)}
                className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[13.5px] font-semibold transition-colors ${
                  active ? "bg-ink text-paper" : "text-pencil hover:bg-grid hover:text-ink"
                }`}
              >
                <Icon aria-hidden="true" className="size-4" />
                {/* On phones only the chosen mode shows its name; the others show just the icon. */}
                <span className={active ? "" : "sr-only sm:not-sr-only"}>{label}</span>
              </button>
            );
          })}
        </div>
        {text.length > MAX_LENGTH * 0.8 && (
          <span className={`shrink-0 text-xs tabular-nums ${tooLong ? "font-semibold text-alert" : "text-pencil"}`}>
            {text.length.toLocaleString()}/{MAX_LENGTH.toLocaleString()}
          </span>
        )}
        {streaming ? (
          <button type="button" onClick={onStop} className="btn-ink size-9 shrink-0 p-0" aria-label="Stop generating" title="Stop generating">
            <LuSquare className="size-3.5 fill-current" />
          </button>
        ) : (
          <button
            type="button"
            onClick={submit}
            disabled={!canSend}
            className="btn-marker size-9 shrink-0 p-0"
            aria-label="Send message"
            title="Send (Enter)"
          >
            <LuArrowUp className="size-5" />
          </button>
        )}
      </div>
    </div>
  );
});

export default Composer;
