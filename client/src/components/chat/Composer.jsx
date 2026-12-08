import { forwardRef, useCallback, useEffect, useImperativeHandle, useLayoutEffect, useRef, useState } from "react";
import { LuArrowUp, LuBug, LuCheck, LuChevronDown, LuSquare, LuX } from "react-icons/lu";
import { MODES, modeById } from "../../lib/modes";
import { HELP_LEVELS, helpById, looksLikeError } from "../../lib/learning";
import Menu from "./Menu";

/**
 * Message box with a mode switch and a help-level picker.
 * Enter sends, Shift+Enter adds a new line, Escape stops a reply.
 */
const Composer = forwardRef(function Composer(
  { mode, onModeChange, helpLevel, onHelpChange, onSend, onStop, streaming, maxLength = 12000, remaining = null },
  ref
) {
  const [text, setText] = useState("");
  const [showHint, setShowHint] = useState(false);
  const [suggestDebug, setSuggestDebug] = useState(false);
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
  const help = helpById(helpLevel);

  // Grow with the text, up to a limit. When empty, fit the placeholder instead, so a long one
  // isn't cut off on a narrow screen (a placeholder doesn't count towards scrollHeight).
  const fitHeight = useCallback(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    const empty = !el.value;
    if (empty) el.value = el.placeholder;
    const height = el.scrollHeight;
    if (empty) el.value = "";
    el.style.height = `${Math.min(height, 260)}px`;
  }, []);
  useLayoutEffect(fitHeight, [text, current.placeholder, showHint, suggestDebug, fitHeight]);
  useEffect(() => {
    window.addEventListener("resize", fitHeight);
    return () => window.removeEventListener("resize", fitHeight);
  }, [fitHeight]);

  const trimmed = text.trim();
  const tooLong = text.length > maxLength;
  const outOfMessages = remaining === 0;
  const canSend = !streaming && trimmed && !tooLong && !outOfMessages;

  const submit = () => {
    if (!canSend) return;
    onSend(trimmed);
    setText("");
    setShowHint(false);
    setSuggestDebug(false);
  };

  const pickMode = (id) => {
    onModeChange(id);
    setShowHint(true);
    if (id === "debug") setSuggestDebug(false);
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
    <div>
      {suggestDebug && mode !== "debug" && (
        <div className="mb-2 flex items-center gap-2 rounded-md border border-line-strong bg-surface py-1.5 pl-3.5 pr-1.5 text-sm text-text-soft">
          <LuBug aria-hidden="true" className="size-4 shrink-0 text-amber" />
          <span className="min-w-0 flex-1">That looks like an error message. Debug mode is built for these.</span>
          <button type="button" className="btn-ghost btn-compact text-amber" onClick={() => pickMode("debug")}>
            Switch to Debug
          </button>
          <button type="button" className="icon-btn size-8 [&_svg]:size-4" onClick={() => setSuggestDebug(false)} aria-label="Dismiss">
            <LuX />
          </button>
        </div>
      )}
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
          onPaste={(e) => {
            if (mode !== "debug" && looksLikeError(e.clipboardData.getData("text"))) setSuggestDebug(true);
          }}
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
          <div role="radiogroup" aria-label="Kind of help" className="thin-scroll -my-1 flex min-w-0 flex-1 gap-0.5 overflow-x-auto py-1">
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
                    active ? "bg-raised text-text shadow-[inset_0_-2px_0_var(--color-amber)]" : "text-muted hover:bg-raised hover:text-text"
                  }`}
                >
                  <Icon aria-hidden="true" className="size-3.5" />
                  {id}
                </button>
              );
            })}
          </div>
          <Menu
            placement="above"
            trigger={({ toggle, props }) => (
              <button
                type="button"
                onClick={toggle}
                {...props}
                aria-label={`How much help: ${help.label}`}
                title={`How much help: ${help.hint}`}
                className="inline-flex min-h-9 shrink-0 items-center gap-1.5 rounded-md border border-line-strong px-2.5 font-mono text-[13px] text-text-soft transition-colors duration-[120ms] hover:bg-raised hover:text-text"
              >
                <help.icon aria-hidden="true" className="size-3.5 text-amber" />
                <span className="hidden sm:inline">{help.label.toLowerCase()}</span>
                <LuChevronDown aria-hidden="true" className="size-3.5 text-muted" />
              </button>
            )}
            items={HELP_LEVELS.map((h) => ({
              label: h.label,
              description: h.hint,
              icon: h.id === helpLevel ? LuCheck : h.icon,
              onSelect: () => onHelpChange(h.id),
            }))}
          />
          {text.length > maxLength * 0.8 && (
            <span className={`shrink-0 font-mono text-xs tabular-nums ${tooLong ? "font-semibold text-alert" : "text-muted"}`}>
              {text.length.toLocaleString()}/{maxLength.toLocaleString()}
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
              title={outOfMessages ? "No messages left today" : "Send (Enter)"}
            >
              <LuArrowUp className="size-[18px]" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
});

export default Composer;
