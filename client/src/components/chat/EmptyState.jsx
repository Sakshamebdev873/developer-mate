import { MODES } from "../../lib/modes";

export default function EmptyState({ name, onPick }) {
  return (
    <div className="mx-auto flex w-full max-w-[46rem] flex-1 flex-col justify-center px-1 py-10">
      <h1 className="text-[clamp(1.9rem,4vw,2.6rem)] font-black leading-tight tracking-[-0.03em]">
        What are you working on{name ? `, ${name}` : ""}?
      </h1>
      <p className="mt-2 text-ink-soft">Ask a question, paste an error, or try one of these.</p>
      <ul className="mt-7 grid gap-2.5 sm:grid-cols-2">
        {MODES.map((m) => (
          <li key={m.id}>
            <button
              type="button"
              onClick={() => onPick(m)}
              className="flex h-full w-full flex-col gap-1.5 rounded-xl border border-line bg-sheet px-4 py-3.5 text-left transition-colors hover:border-ink"
            >
              <span className="flex items-center gap-1.5 text-[13px] font-semibold text-pencil">
                <m.icon aria-hidden="true" className="size-4" /> {m.label}
              </span>
              <span className="line-clamp-2 text-[15px] leading-snug">{m.starterTitle ?? m.starter}</span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
