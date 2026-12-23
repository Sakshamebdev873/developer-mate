import { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { LuArrowLeft, LuCircleCheck, LuCircleX, LuDumbbell, LuEye, LuLightbulb, LuMessageSquare, LuPlay, LuRotateCcw } from "react-icons/lu";
import { api, errorMessage } from "../lib/api";
import { checkCode, helpPrompt } from "../lib/practice";
import { usePractice } from "../lib/usePractice";
import { useConfirm } from "../components/ConfirmDialog";
import CodeBlock from "../components/chat/CodeBlock";
import InlineCode from "../components/chat/InlineCode";
import Markdown from "../components/chat/Markdown";
import { PracticeStatus } from "../components/chat/RecapCard";

export default function ExercisePage() {
  const { id } = useParams();
  // A new exercise gets a fresh page: no code, hints or results carried over.
  return <Exercise key={id} id={id} />;
}

function Exercise({ id }) {
  const navigate = useNavigate();
  const [exercise, setExercise] = useState(null);
  const [loadError, setLoadError] = useState("");
  const [saveError, setSaveError] = useState("");
  const [code, setCode] = useState("");
  const [hintsShown, setHintsShown] = useState(0);
  const [running, setRunning] = useState("");
  const [result, setResult] = useState(null);
  const practice = usePractice();
  const savedCode = useRef("");
  const saveQueue = useRef(Promise.resolve());
  const [dialog, confirm] = useConfirm();

  useEffect(() => {
    let cancelled = false;
    api
      .get(`/learning/exercises/${id}`)
      .then(({ data }) => {
        if (cancelled) return;
        const start = data.exercise.code ?? data.exercise.starter;
        setExercise(data.exercise);
        setCode(start);
        savedCode.current = start;
        document.title = `${data.exercise.title} | Dev Mate`;
      })
      .catch((err) => !cancelled && setLoadError(errorMessage(err)));
    return () => {
      cancelled = true;
    };
  }, [id]);

  // One save at a time, so an older response never replaces a newer one.
  const save = (patch) => {
    saveQueue.current = saveQueue.current.then(() => sendSave(patch));
  };
  const sendSave = async (patch) => {
    try {
      const { data } = await api.patch(`/learning/exercises/${id}`, patch);
      if (patch.code !== undefined) savedCode.current = patch.code;
      setExercise(data.exercise);
      setSaveError("");
    } catch (err) {
      setSaveError(`Your progress wasn't saved. ${errorMessage(err)}`);
    }
  };

  const check = async () => {
    if (running) return;
    setRunning("Running your code…");
    setResult(null);
    const outcome = await checkCode({
      language: exercise.language,
      code,
      checks: exercise.checks,
      onUpdate: ({ status }) => setRunning(status || "Running your code…"),
    });
    setRunning("");
    setResult(outcome);
    // The sandbox not starting isn't the learner's attempt.
    save(outcome.runnerFailed ? { code } : { code, passed: outcome.passed });
  };

  const onKeyDown = (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
      e.preventDefault();
      check();
      return;
    }
    // Tab indents. Shift+Tab still moves focus, so keyboard users can leave the editor.
    if (e.key !== "Tab" || e.shiftKey) return;
    e.preventDefault();
    const { selectionStart: from, selectionEnd: to } = e.target;
    e.target.setRangeText(exercise.language === "python" ? "    " : "  ", from, to, "end");
    setCode(e.target.value);
  };

  if (loadError || !exercise) {
    return (
      <main className="min-h-dvh bg-bg px-4 py-6 sm:px-6">
        <div className="mx-auto max-w-[46rem]">
          <BackLink />
          {loadError ? (
            <div className="mt-10">
              <p className="font-mono text-[13px] text-alert">error: couldn&apos;t open this exercise</p>
              <p className="mt-2 text-text">{loadError}</p>
            </div>
          ) : (
            <div role="status" aria-label="Loading exercise" className="mt-8 space-y-4">
              <div className="skeleton h-8 w-1/2" />
              <div className="skeleton h-48 rounded-lg" />
            </div>
          )}
        </div>
      </main>
    );
  }

  const hints = exercise.hints.slice(0, hintsShown);
  const passedCount = result?.results.filter((r) => r.ok).length ?? 0;

  return (
    <main className="min-h-dvh bg-bg px-4 py-6 sm:px-6">
      <div className="mx-auto max-w-[46rem] pb-16">
        <BackLink />
        <p className="mt-6 font-mono text-xs text-amber">
          practice · {exercise.concept} · {exercise.language}
        </p>
        <h1 className="mt-2 font-mono text-2xl font-bold leading-tight text-text">{exercise.title}</h1>
        <div className="answer mt-3">
          <Markdown>{exercise.task}</Markdown>
        </div>

        <label htmlFor="code" className="field-label mt-6">
          Your code
        </label>
        <textarea
          id="code"
          value={code}
          onChange={(e) => setCode(e.target.value)}
          onKeyDown={onKeyDown}
          onBlur={() => code !== savedCode.current && save({ code })}
          rows={Math.min(24, Math.max(9, code.split("\n").length + 1))}
          maxLength={10000}
          spellCheck={false}
          autoCapitalize="off"
          autoCorrect="off"
          wrap="off"
          aria-describedby="code-help"
          className="thin-scroll block w-full resize-y overflow-x-auto rounded-md border border-line-strong bg-code-bg px-4 py-3.5 font-mono text-[13.5px] leading-[1.7] text-text focus:border-amber focus:outline-none"
        />
        <p id="code-help" className="mt-1.5 text-xs text-muted">
          Ctrl+Enter checks your code. Tab indents; Shift+Tab leaves the editor.
        </p>

        <div className="mt-4 flex flex-wrap items-center gap-2">
          <button type="button" className="btn-primary btn-compact" onClick={check} disabled={Boolean(running) || !code.trim()}>
            <LuPlay aria-hidden="true" className="size-4" /> {running ? "Checking…" : "Check my code"}
          </button>
          {hintsShown < exercise.hints.length && (
            <button type="button" className="btn-secondary btn-compact" onClick={() => setHintsShown((n) => n + 1)}>
              <LuLightbulb aria-hidden="true" className="size-4" /> {hintsShown ? "Another hint" : "Give me a hint"}
            </button>
          )}
          <button
            type="button"
            className="btn-ghost btn-compact"
            onClick={() => navigate(`/chat?mode=debug&help=hint&prompt=${encodeURIComponent(helpPrompt({ exercise, code, result }))}`)}
          >
            <LuMessageSquare aria-hidden="true" className="size-4" /> Ask Dev Mate
          </button>
          {code !== exercise.starter && (
            <button
              type="button"
              className="btn-ghost btn-compact"
              onClick={async () => {
                const ok = await confirm({
                  title: "Start over?",
                  body: "Your code will be replaced with the starting code.",
                  confirmLabel: "Start over",
                });
                if (!ok) return;
                setCode(exercise.starter);
                setResult(null);
                save({ code: exercise.starter });
              }}
            >
              <LuRotateCcw aria-hidden="true" className="size-4" /> Start over
            </button>
          )}
        </div>

        {hints.length > 0 && (
          <ol aria-label="Hints" aria-live="polite" className="mt-5 space-y-2">
            {hints.map((h, i) => (
              <li key={i} className="rounded-md border border-line-strong bg-surface px-3.5 py-2.5 text-[15px] text-text-soft">
                <span className="mr-2 font-mono text-xs text-amber">hint {i + 1}</span>
                <InlineCode text={h} />
              </li>
            ))}
          </ol>
        )}

        <section aria-label="Checks" className="mt-8">
          <h2 className="font-mono text-base font-bold text-text">Checks</h2>
          <p role="status" className="mt-1 text-[15px] text-text-soft">
            {running
              ? running
              : result?.passed
                ? "All checks pass. Nice work."
                : result && !result.error
                  ? `${passedCount} of ${exercise.checks.length} pass.`
                  : result
                    ? "Your code stopped before the checks finished."
                    : "Your function should return these values."}
          </p>
          {result?.error && (
            <pre className="thin-scroll mt-3 max-h-56 overflow-auto whitespace-pre-wrap rounded-md border border-alert/30 bg-alert-soft px-3.5 py-2.5 font-mono text-[13px] text-alert">
              {result.error}
            </pre>
          )}
          <ul className="mt-3 divide-y divide-line rounded-lg border border-line bg-surface">
            {exercise.checks.map((c, i) => {
              const r = result?.results[i];
              return (
                <li key={i} className="flex items-start gap-3 px-4 py-2.5 font-mono text-[13px]">
                  <span className="mt-0.5 size-4 shrink-0 [&_svg]:size-4">
                    {r?.ok ? (
                      <LuCircleCheck aria-label="Passes" className="text-care" />
                    ) : r ? (
                      <LuCircleX aria-label="Fails" className="text-alert" />
                    ) : null}
                  </span>
                  <span className="min-w-0 flex-1 break-words text-text">
                    {c.call} <span className="text-muted">should return</span> {c.expected}
                    {r && !r.ok && <span className="block text-alert">{r.error ?? `got ${r.got}`}</span>}
                  </span>
                </li>
              );
            })}
          </ul>
          {result?.printed && (
            <>
              <h3 className="mt-4 text-sm text-muted">Your code printed</h3>
              <pre className="thin-scroll mt-1 max-h-48 overflow-auto whitespace-pre-wrap font-mono text-[13px] text-text-soft">{result.printed}</pre>
            </>
          )}
        </section>

        {saveError && (
          <p role="alert" className="mt-5 rounded-md border border-alert/30 bg-alert-soft px-3.5 py-2.5 text-sm text-alert">
            {saveError}
          </p>
        )}

        <section className="mt-8" aria-label="Solution">
          {exercise.solution ? (
            <>
              <h2 className="mb-3 font-mono text-base font-bold text-text">{exercise.solved ? "One way to write it" : "Solution"}</h2>
              <CodeBlock code={exercise.solution} language={exercise.language} />
              <button
                type="button"
                className="btn-secondary mt-5"
                disabled={Boolean(practice.busy)}
                onClick={() => practice.start(exercise.concept, exercise.language)}
              >
                <LuDumbbell aria-hidden="true" className="size-4" /> Another one like this
              </button>
              <PracticeStatus practice={practice} />
            </>
          ) : (
            (exercise.attempts > 0 || hintsShown > 0) && (
              <button type="button" className="btn-ghost btn-compact -ml-3" onClick={() => save({ revealed: true })}>
                <LuEye aria-hidden="true" className="size-4" /> Show me the solution
              </button>
            )
          )}
        </section>
      </div>
      {dialog}
    </main>
  );
}

const BackLink = () => (
  <Link to="/learn" className="btn-ghost btn-compact -ml-3">
    <LuArrowLeft aria-hidden="true" className="size-4" /> What you&apos;ve learned
  </Link>
);
