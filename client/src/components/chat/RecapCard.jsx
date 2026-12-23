import { Link } from "react-router-dom";
import { LuDumbbell, LuNotebookPen } from "react-icons/lu";
import InlineCode from "./InlineCode";
import { usePractice } from "../../lib/usePractice";

const ROWS = [
  ["mistake", "What went wrong"],
  ["fix", "What fixed it"],
  ["practise", "Try next"],
];

/** "What did I learn?": the saved recap of a chat, with an exercise one click away. */
export default function RecapCard({ recap, stale, busy, onRefresh }) {
  const practice = usePractice();
  return (
    <section aria-label="What you learned" className="rounded-lg border border-line-strong bg-surface p-4">
      <p className="font-mono text-[11px] uppercase tracking-[0.06em] text-amber">what you learned</p>
      <p className="mt-2 text-[15.5px] leading-relaxed text-text">
        <InlineCode text={recap.learned} />
      </p>
      <dl className="mt-3 space-y-2 text-[15px]">
        {ROWS.filter(([key]) => recap[key]).map(([key, label]) => (
          <div key={key}>
            <dt className="text-sm text-muted">{label}</dt>
            <dd className="text-text-soft">
              <InlineCode text={recap[key]} />
            </dd>
          </div>
        ))}
      </dl>
      {recap.concepts.length > 0 && (
        <ul className="mt-4 flex flex-wrap gap-2" aria-label="Practise a concept from this chat">
          {recap.concepts.map((concept) => (
            <li key={concept}>
              <button
                type="button"
                className="btn-secondary btn-compact"
                disabled={Boolean(practice.busy)}
                onClick={() => practice.start(concept, recap.language)}
              >
                <LuDumbbell aria-hidden="true" className="size-4" /> Practise {concept}
              </button>
            </li>
          ))}
        </ul>
      )}
      <PracticeStatus practice={practice} />
      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
        <Link to="/learn" className="text-amber underline underline-offset-2">
          Everything you&apos;ve learned
        </Link>
        {stale && (
          <button type="button" className="btn-ghost btn-compact -my-1 px-2" onClick={onRefresh} disabled={busy}>
            <LuNotebookPen aria-hidden="true" className="size-4" />
            {busy ? "Updating…" : "Update with the latest replies"}
          </button>
        )}
      </div>
    </section>
  );
}

export function PracticeStatus({ practice }) {
  return (
    <>
      <p role="status" className={practice.busy ? "mt-3 font-mono text-[13px] text-muted" : "sr-only"}>
        {practice.busy && <span className="caret">{practice.status}</span>}
      </p>
      {practice.error && (
        <p role="alert" className="mt-3 rounded-md border border-alert/30 bg-alert-soft px-3.5 py-2.5 text-sm text-alert">
          {practice.error}
        </p>
      )}
    </>
  );
}
