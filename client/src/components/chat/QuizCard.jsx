import { useState } from "react";
import { LuCircleCheck, LuCircleX } from "react-icons/lu";
import Markdown from "./Markdown";

/**
 * "Check my understanding": one multiple-choice question about a reply. The right answer only
 * comes back from the server after the learner picks, so it can't be peeked at.
 */
export default function QuizCard({ quiz, onPick }) {
  const [busy, setBusy] = useState(false);
  const answered = quiz.picked != null && quiz.answer != null;
  const correct = answered && quiz.picked === quiz.answer;

  const pick = async (i) => {
    if (answered || busy) return;
    setBusy(true);
    try {
      await onPick(i);
    } finally {
      setBusy(false);
    }
  };

  return (
    <section aria-label="Check your understanding" className="mt-4 rounded-lg border border-line-strong bg-surface p-4">
      <p className="font-mono text-[11px] uppercase tracking-[0.06em] text-amber">check your understanding</p>
      <div className="answer mt-2 text-text">
        <Markdown>{quiz.question}</Markdown>
      </div>
      <ul className="mt-3 grid gap-2">
        {quiz.choices.map((choice, i) => {
          const isPicked = quiz.picked === i;
          const isAnswer = answered && quiz.answer === i;
          const tone = isAnswer
            ? "border-care/60 bg-care-soft text-care"
            : isPicked
              ? "border-alert/50 bg-alert-soft text-alert"
              : "border-line-strong text-text-soft hover:bg-raised hover:text-text";
          return (
            <li key={i}>
              <button
                type="button"
                disabled={answered || busy}
                aria-pressed={isPicked}
                onClick={() => pick(i)}
                className={`flex w-full items-start gap-2.5 rounded-md border px-3 py-2.5 text-left text-[15px] transition-colors duration-[120ms] disabled:cursor-default ${tone}`}
              >
                <span className="font-mono text-xs leading-6 opacity-70">{String.fromCharCode(97 + i)}</span>
                <span className="min-w-0 flex-1 [&_code]:rounded-sm [&_code]:bg-raised [&_code]:px-1 [&_code]:font-mono [&_code]:text-[0.9em]">
                  <InlineCode text={choice} />
                </span>
                {isAnswer && <LuCircleCheck aria-label="Correct answer" className="mt-1 size-4 shrink-0" />}
                {isPicked && !isAnswer && <LuCircleX aria-label="Your answer" className="mt-1 size-4 shrink-0" />}
              </button>
            </li>
          );
        })}
      </ul>
      {answered && (
        <p role="status" className="mt-3 text-[15px] text-text-soft">
          <strong className={correct ? "text-care" : "text-text"}>{correct ? "That's it. " : "Not quite. "}</strong>
          {quiz.explanation}
        </p>
      )}
    </section>
  );
}

/** Renders `backticked` parts of a short string as code, without a full Markdown pass. */
function InlineCode({ text }) {
  return text.split(/(`[^`]+`)/g).map((part, i) =>
    part.startsWith("`") && part.endsWith("`") && part.length > 1 ? <code key={i}>{part.slice(1, -1)}</code> : part
  );
}
