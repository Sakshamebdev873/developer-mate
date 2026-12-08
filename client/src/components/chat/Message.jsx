import { memo, useEffect, useRef, useState } from "react";
import {
  LuCheck,
  LuCircleHelp,
  LuCopy,
  LuLightbulb,
  LuPencil,
  LuRefreshCw,
  LuThumbsDown,
  LuThumbsUp,
  LuWandSparkles,
} from "react-icons/lu";
import Logo from "../Logo";
import Markdown from "./Markdown";
import Menu from "./Menu";
import QuizCard from "./QuizCard";
import { modeById } from "../../lib/modes";
import { splitCare, stripCare } from "../../lib/care";
import { FEEDBACK_REASONS, FOLLOW_UPS, helpById, nextHelp } from "../../lib/learning";

const isSaved = (m) => m.id && !String(m.id).startsWith("tmp-");

function CopyButton({ text }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      className="icon-btn"
      aria-label={copied ? "Copied" : "Copy reply"}
      title={copied ? "Copied" : "Copy reply"}
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text);
          setCopied(true);
          setTimeout(() => setCopied(false), 1800);
        } catch {
          /* clipboard blocked */
        }
      }}
    >
      {copied ? <LuCheck /> : <LuCopy />}
    </button>
  );
}

function UserMessage({ message, canEdit, actions }) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(message.content);
  const ref = useRef(null);

  useEffect(() => {
    if (!editing) return;
    const el = ref.current;
    el?.focus();
    el?.setSelectionRange(el.value.length, el.value.length);
  }, [editing]);

  const save = () => {
    const text = draft.trim();
    if (!text) return;
    setEditing(false);
    if (text !== message.content) actions.edit(message.id, text);
  };

  return (
    <div className="group flex flex-col items-end">
      <p className="mb-1.5 font-mono text-xs text-muted">
        <span className="text-amber" aria-hidden="true">
          ›
        </span>{" "}
        you{message.edited && <span className="text-faint"> · edited</span>}
      </p>
      {editing ? (
        <div className="w-full max-w-[90%] sm:max-w-[85%]">
          <label htmlFor={`edit-${message.id}`} className="sr-only">
            Edit your message
          </label>
          <textarea
            id={`edit-${message.id}`}
            ref={ref}
            value={draft}
            rows={Math.min(12, Math.max(2, draft.split("\n").length))}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Escape") setEditing(false);
              if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                e.preventDefault();
                save();
              }
            }}
            className="field thin-scroll h-auto resize-y py-2.5 leading-relaxed"
          />
          <div className="mt-2 flex flex-wrap items-center justify-end gap-2">
            <span className="mr-auto text-xs text-muted">Replies after this message will be replaced.</span>
            <button type="button" className="btn-secondary btn-compact" onClick={() => setEditing(false)}>
              Cancel
            </button>
            <button type="button" className="btn-primary btn-compact" onClick={save} disabled={!draft.trim()}>
              Save and send
            </button>
          </div>
        </div>
      ) : (
        <div className="flex max-w-[90%] items-start gap-1 sm:max-w-[85%]">
          {canEdit && (
            <button
              type="button"
              className="icon-btn mt-1 hover-device:opacity-0 hover-device:group-hover:opacity-100 hover-device:focus-visible:opacity-100"
              onClick={() => {
                setDraft(message.content);
                setEditing(true);
              }}
              aria-label="Edit message"
              title="Edit and resend"
            >
              <LuPencil />
            </button>
          )}
          <div className="min-w-0 whitespace-pre-wrap break-words rounded-lg bg-raised px-4 py-3 text-[15.5px] leading-relaxed text-text">
            {message.content}
          </div>
        </div>
      )}
    </div>
  );
}

function FeedbackButtons({ message, actions }) {
  const rating = message.feedback?.rating;
  return (
    <>
      <button
        type="button"
        className={`icon-btn ${rating === "up" ? "text-amber" : ""}`}
        aria-pressed={rating === "up"}
        aria-label="Good reply"
        title="Good reply"
        onClick={() => actions.feedback(message.id, rating === "up" ? null : "up")}
      >
        <LuThumbsUp />
      </button>
      <Menu
        align="left"
        placement="above"
        trigger={({ toggle, props }) =>
          rating === "down" ? (
            <button
              type="button"
              className="icon-btn text-amber"
              aria-pressed="true"
              aria-label="Bad reply (undo)"
              title="Undo rating"
              onClick={() => actions.feedback(message.id, null)}
            >
              <LuThumbsDown />
            </button>
          ) : (
            <button type="button" className="icon-btn" onClick={toggle} aria-label="Bad reply" title="Bad reply" {...props}>
              <LuThumbsDown />
            </button>
          )
        }
        items={FEEDBACK_REASONS.map((r) => ({ label: r.label, onSelect: () => actions.feedback(message.id, "down", r.id) }))}
      />
    </>
  );
}

function ModelMessage({ message, streaming, isLast, canAct, helpLevel, actions }) {
  const [quizBusy, setQuizBusy] = useState(false);
  const mode = message.mode ? modeById(message.mode) : null;
  const level = message.helpLevel && message.helpLevel !== "show" ? helpById(message.helpLevel) : null;
  const { care, body } = splitCare(message.content);
  const waiting = streaming && !care && !body;
  const saved = isSaved(message);
  const bigger = isLast && canAct ? nextHelp(helpLevel) : null;
  const followUps = isLast && canAct && message.content && !message.stopped ? FOLLOW_UPS[message.mode] ?? FOLLOW_UPS.mentor : [];
  const canQuiz = canAct && saved && message.content && !message.stopped && !message.quiz && message.mode !== "mentor";

  const askQuiz = async () => {
    setQuizBusy(true);
    try {
      await actions.quiz(message.id);
    } finally {
      setQuizBusy(false);
    }
  };

  return (
    <article className="group" aria-busy={streaming || undefined}>
      <div className="mb-2.5 flex items-center gap-2">
        <Logo withName={false} size="sm" />
        <span className="font-mono text-[13px] text-muted">devmate</span>
        {mode && mode.id !== "mentor" && (
          <span className="rounded-sm border border-line-strong px-1.5 py-px font-mono text-[11px] text-muted">{mode.id}</span>
        )}
        {level && (
          <span className="rounded-sm border border-line-strong px-1.5 py-px font-mono text-[11px] text-muted" title={level.hint}>
            {level.label.toLowerCase()}
          </span>
        )}
      </div>

      {!message.content && message.stopped && !streaming ? (
        <p className="text-sm text-muted">You stopped this reply before Dev Mate started writing.</p>
      ) : waiting ? (
        <p className="font-mono text-sm text-muted">
          <span className="caret">{message.rewriting ? "rewriting with less code" : "thinking"}</span>
        </p>
      ) : (
        <div className={`answer ${streaming ? "is-streaming" : ""}`}>
          {care && <p className="care-line">{care}</p>}
          {body && <Markdown>{body}</Markdown>}
        </div>
      )}

      {message.stopped && message.content && !streaming && <p className="mt-2 text-sm text-muted">Stopped before the reply finished.</p>}

      {message.quiz && <QuizCard quiz={message.quiz} onPick={(i) => actions.answerQuiz(message.id, i)} />}

      {!streaming && (message.content || message.stopped) && (
        <div
          className={`mt-2 -ml-2 flex flex-wrap items-center gap-0.5 transition-opacity ${
            isLast ? "" : "hover-device:opacity-0 hover-device:group-hover:opacity-100 hover-device:focus-within:opacity-100 hover-device:has-[[aria-expanded=true]]:opacity-100"
          }`}
        >
          {message.content && <CopyButton text={stripCare(message.content)} />}
          {saved && message.content && <FeedbackButtons message={message} actions={actions} />}
          {isLast && canAct && (
            <Menu
              align="left"
              placement="above"
              trigger={({ toggle, props }) => (
                <button type="button" className="icon-btn" onClick={toggle} aria-label="Rewrite reply" title="Rewrite reply" {...props}>
                  <LuWandSparkles />
                </button>
              )}
              items={[
                { label: "Regenerate", icon: LuRefreshCw, onSelect: () => actions.regenerate() },
                message.content && { label: "Simpler", onSelect: () => actions.regenerate("simpler") },
                message.content && { label: "More detail", onSelect: () => actions.regenerate("deeper") },
              ]}
            />
          )}
          {canQuiz && (
            <button type="button" className="btn-ghost btn-compact ml-1 px-2.5" onClick={askQuiz} disabled={quizBusy}>
              <LuCircleHelp aria-hidden="true" className="size-4" />
              {quizBusy ? "Writing a question…" : "Check my understanding"}
            </button>
          )}
          {bigger && message.content && (
            <button
              type="button"
              className="btn-ghost btn-compact px-2.5"
              onClick={() => actions.biggerHint(bigger.id)}
              title={`Switch to "${bigger.label}" and ask again`}
            >
              <LuLightbulb aria-hidden="true" className="size-4" />
              {bigger.id === "show" ? "Show me the answer" : "Give me a bigger hint"}
            </button>
          )}
        </div>
      )}

      {followUps.length > 0 && (
        <ul className="mt-3 flex flex-wrap gap-2" aria-label="Suggested next questions">
          {followUps.map((f) => (
            <li key={f.text}>
              <button
                type="button"
                onClick={() => actions.followUp(f)}
                className="rounded-md border border-line-strong px-3 py-1.5 text-left text-sm text-text-soft transition-colors duration-[120ms] hover:border-amber/60 hover:bg-raised hover:text-text"
              >
                {f.fill ? `${f.text.replace(/:\s*$/, "")}…` : f.text}
              </button>
            </li>
          ))}
        </ul>
      )}
    </article>
  );
}

function Message({ message, streaming, isLast, canAct, helpLevel, actions }) {
  if (message.role === "user") return <UserMessage message={message} canEdit={canAct && isSaved(message)} actions={actions} />;
  return <ModelMessage message={message} streaming={streaming} isLast={isLast} canAct={canAct} helpLevel={helpLevel} actions={actions} />;
}

export default memo(Message);
