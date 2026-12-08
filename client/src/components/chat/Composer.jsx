import { forwardRef, useImperativeHandle, useLayoutEffect, useRef, useState } from "react";
import { LuArrowUp, LuSquare } from "react-icons/lu";
import { MODES, modeById } from "../../lib/modes";

const MAX_LENGTH = 12000;

/** Message box with a mode switch. Enter sends, Shift+Enter adds a new line, Escape stops a reply. */
const Composer = forwardRef(function Composer({ mode, onModeChange, onSend, onStop, streaming }, ref) {
  const [text, setText] = useState("");
  const [showHint, setShowHint] = useState(false);
  const textareaRef = useRef(null);
  const radioRefs = useRef([]);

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

  const current = modeById(mode);

  // Grow with the text, up to a limit. When empty, fit the placeholder instead, so a long one
  // isn't cut off on a narrow screen (a placeholder doesn't count towards scrollHeight).
  useLayoutEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    if (!text) el.value = current.placeholder;
    const height = el.scrollHeight;
    if (!text) el.value = "";
    el.style.height = `${Math.min(height, 260)}px`;
  }, [text, current.placeholder, showHint]);

  const trimmed = text.trim();
  const tooLong = text.length > MAX_LENGTH;
  const canSend = !streaming && trimmed && !tooLong;

  const submit = () => {
    if (!canSend) return;
    onSend(trimmed);
    setText("");
    setShowHint(false);
  };

  const pickMode = (id) => {
    onModeChange(id);
    setShowHint(true);
  };

  // Radio group keyboard: arrows move the choice and the focus together.
  const onRadioKey = (e, index) => {
    const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
    let next = null;
    if (step) next = (index + step + MODES.length) % MODES.length;
    if (e.key === "Home") next = 0;
    if (e.key === "End") next = MODES.length - 1;
    if (next === null) return;
    e.preventDefault();
    pickMode(MODES[next].id);
    radioRefs.current[next]?.focus();
  };

  return (
    <div className="rounded-lg border border-line-strong bg-surface transition-colors duration-[120ms] focus-within:border-amber">
      {showHint && (
        <p className="px-4 pt-3 font-mono text-xs text-muted" aria-live="polite">
          {current.id}: {current.hint}
        </p>
      )}
      <label htmlFor="composer" className="sr-only">
        Message Dev Mate
      </label>
      <textarea
        id="composer"
        ref={textareaRef}
        rows={1}
        value={text}
        title="Enter to send, Shift+Enter for a new line"
        onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
            e.preventDefault();
            submit();
          }
          if (e.key === "Escape" && streaming) {
            e.preventDefault();
            onStop();
          }
        }}
        placeholder={current.placeholder}
        className={`thin-scroll block max-h-[260px] w-full resize-none bg-transparent px-4 pb-1.5 text-[15.5px] leading-[1.6] text-text placeholder:text-muted focus:outline-none focus-visible:outline-none ${
          showHint ? "pt-1.5" : "pt-3.5"
        }`}
      />
      <div className="flex items-center gap-2 p-2.5">
        <div
          role="radiogroup"
          aria-label="Kind of help"
          className="thin-scroll -my-1 flex min-w-0 flex-1 gap-0.5 overflow-x-auto py-1"
        >
          {MODES.map(({ id, icon: Icon, hint }, i) => {
            const active = id === mode;
            return (
              <button
                key={id}
                ref={(el) => (radioRefs.current[i] = el)}
                type="button"
                role="radio"
                aria-checked={active}
                tabIndex={active ? 0 : -1}
                title={hint}
                onClick={() => pickMode(id)}
                onKeyDown={(e) => onRadioKey(e, i)}
                className={`inline-flex min-h-9 shrink-0 items-center gap-1.5 rounded-md px-2.5 py-2 font-mono text-[13px] transition-colors duration-[120ms] ${
                  active
                    ? "bg-raised text-text shadow-[inset_0_-2px_0_var(--color-amber)]"
                    : "text-muted hover:bg-raised hover:text-text"
                }`}
              >
                <Icon aria-hidden="true" className="size-3.5" />
                {id}
              </button>
            );
          })}
        </div>
        {text.length > MAX_LENGTH * 0.8 && (
          <span className={`shrink-0 font-mono text-xs tabular-nums ${tooLong ? "font-semibold text-alert" : "text-muted"}`}>
            {text.length.toLocaleString()}/{MAX_LENGTH.toLocaleString()}
          </span>
        )}
        {streaming ? (
          <button
            type="button"
            onClick={onStop}
            className="btn-secondary btn-compact size-9 shrink-0 p-0"
            aria-label="Stop generating"
            title="Stop generating (Esc)"
          >
            <LuSquare className="size-3.5 fill-current" />
          </button>
        ) : (
          <button
            type="button"
            onClick={submit}
            disabled={!canSend}
            className="btn-primary btn-compact size-9 shrink-0 p-0"
            aria-label="Send message"
            title="Send (Enter)"
          >
            <LuArrowUp className="size-[18px]" />
          </button>
        )}
      </div>
    </div>
  );
});

export default Composer;
