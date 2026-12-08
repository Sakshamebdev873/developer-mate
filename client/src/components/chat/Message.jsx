import { memo, useState } from "react";
import { LuCheck, LuCopy, LuRefreshCw } from "react-icons/lu";
import Logo from "../Logo";
import Markdown from "./Markdown";
import { modeById } from "../../lib/modes";
import { splitCare, stripCare } from "../../lib/care";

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

function Message({ message, streaming, isLast, canRegenerate, onRegenerate }) {
  if (message.role === "user") {
    return (
      <div className="flex flex-col items-end">
        <p className="mb-1.5 font-mono text-xs text-muted">
          <span className="text-amber" aria-hidden="true">
            ›
          </span>{" "}
          you
        </p>
        <div className="max-w-[90%] whitespace-pre-wrap break-words rounded-lg bg-raised px-4 py-3 text-[15.5px] leading-relaxed text-text sm:max-w-[85%]">
          {message.content}
        </div>
      </div>
    );
  }

  const mode = message.mode ? modeById(message.mode) : null;
  const { care, body } = splitCare(message.content);
  const waiting = streaming && !care && !body;

  return (
    <article className="group" aria-busy={streaming || undefined}>
      <div className="mb-2.5 flex items-center gap-2">
        <Logo withName={false} size="sm" />
        <span className="font-mono text-[13px] text-muted">devmate</span>
        {mode && mode.id !== "mentor" && (
          <span className="rounded-sm border border-line-strong px-1.5 py-px font-mono text-[11px] text-muted">
            {mode.id}
          </span>
        )}
      </div>

      {!message.content && message.stopped && !streaming ? (
        <p className="text-sm text-muted">You stopped this reply before Dev Mate started writing.</p>
      ) : waiting ? (
        <p className="font-mono text-sm text-muted">
          <span className="caret">thinking</span>
        </p>
      ) : (
        <div className={`answer ${streaming ? "is-streaming" : ""}`}>
          {care && <p className="care-line">{care}</p>}
          {body && <Markdown>{body}</Markdown>}
        </div>
      )}

      {message.stopped && message.content && !streaming && (
        <p className="mt-2 text-sm text-muted">Stopped before the reply finished.</p>
      )}

      {!streaming && (message.content || message.stopped) && (
        <div
          className={`mt-2 -ml-2 flex gap-0.5 transition-opacity ${isLast ? "" : "hover-device:opacity-0 hover-device:group-hover:opacity-100 hover-device:focus-within:opacity-100"}`}
        >
          {message.content && <CopyButton text={stripCare(message.content)} />}
          {isLast && canRegenerate && (
            <button type="button" className="icon-btn" onClick={onRegenerate} aria-label="Regenerate reply" title="Regenerate reply">
              <LuRefreshCw />
            </button>
          )}
        </div>
      )}
    </article>
  );
}

export default memo(Message);
