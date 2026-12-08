import { memo, useState } from "react";
import { LuCheck, LuCopy, LuRefreshCw } from "react-icons/lu";
import Logo from "../Logo";
import Markdown from "./Markdown";
import { modeById } from "../../lib/modes";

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
          setTimeout(() => setCopied(false), 1500);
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
      <div className="flex justify-end">
        <div className="max-w-[85%] whitespace-pre-wrap break-words rounded-2xl rounded-br-sm bg-marker-soft px-4 py-3 text-[15.5px] leading-relaxed">
          {message.content}
        </div>
      </div>
    );
  }

  const mode = message.mode ? modeById(message.mode) : null;
  const waiting = streaming && !message.content;

  return (
    <article className="group" aria-busy={streaming || undefined}>
      <div className="mb-2 flex items-center gap-2 text-sm font-semibold">
        <Logo withName={false} className="[&_svg]:size-5" />
        Dev Mate
        {mode && mode.id !== "mentor" && (
          <span className="rounded-full border border-line px-2 py-px text-xs font-medium text-pencil">{mode.label}</span>
        )}
      </div>

      {!message.content && message.stopped && !streaming ? (
        <p className="text-pencil">You stopped this reply before Dev Mate started writing.</p>
      ) : waiting ? (
        <p className="text-pencil">
          <span className="caret">Thinking</span>
        </p>
      ) : (
        <div className={`answer ${streaming ? "is-streaming" : ""}`}>
          <Markdown>{message.content}</Markdown>
        </div>
      )}

      {message.stopped && message.content && !streaming && (
        <p className="mt-2 text-sm text-pencil">Stopped before the reply finished.</p>
      )}

      {!streaming && (message.content || message.stopped) && (
        <div
          className={`mt-2 flex gap-0.5 transition-opacity ${isLast ? "" : "opacity-0 group-hover:opacity-100 focus-within:opacity-100"}`}
        >
          {message.content && <CopyButton text={message.content} />}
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
