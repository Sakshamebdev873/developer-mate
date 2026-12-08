import { MODES } from "../../lib/modes";

export default function EmptyState({ name, onPick }) {
  return (
    <div className="mx-auto flex w-full max-w-[46rem] flex-1 flex-col justify-center py-10">
      <h1 className="font-mono text-[clamp(1.75rem,3.6vw,2.25rem)] font-bold leading-tight tracking-[-0.02em] text-text">
        What are you working on{name ? `, ${name}` : ""}?
      </h1>
      <p className="mt-2 text-text-soft">Ask a question, paste an error, or try one of these.</p>
      <ul className="mt-7 grid gap-2.5 sm:grid-cols-2">
        {MODES.map((m, i) => (
          <li key={m.id}>
            <button
              type="button"
              onClick={() => onPick(m)}
              className="flex h-full w-full flex-col gap-1.5 rounded-lg border border-line bg-surface px-4 py-3.5 text-left transition-colors duration-[120ms] hover:border-line-strong hover:bg-raised"
            >
              <span className="font-mono text-xs text-amber">
                {String(i + 1).padStart(2, "0")} {m.id}
              </span>
              <span className="line-clamp-2 text-[15px] leading-snug text-text-soft">{m.starterTitle ?? m.starter}</span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
