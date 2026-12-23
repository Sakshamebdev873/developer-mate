import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { LuArrowLeft, LuCircleCheck, LuDumbbell, LuTrash2 } from "react-icons/lu";
import { useAuth } from "../context/AuthContext";
import { api, errorMessage } from "../lib/api";
import { defaultPracticeLanguage, PRACTICE_LANGUAGES } from "../lib/practice";
import { usePractice } from "../lib/usePractice";
import { useConfirm } from "../components/ConfirmDialog";
import InlineCode from "../components/chat/InlineCode";
import { PracticeStatus } from "../components/chat/RecapCard";

const plural = (n, word) => `${n} ${word}${n === 1 ? "" : "s"}`;

/** "In 3 chats · 1 of 2 questions right · 1 exercise solved" */
function conceptFacts(c) {
  const asked = c.quizRight + c.quizWrong;
  return [
    c.chats.length > 0 && `in ${plural(c.chats.length, "chat")}`,
    asked > 0 && `${c.quizRight} of ${plural(asked, "question")} right`,
    c.solved > 0 && `${plural(c.solved, "exercise")} solved`,
  ]
    .filter(Boolean)
    .join(" · ");
}

function ConceptRow({ concept, practice, language }) {
  return (
    <li className="flex flex-wrap items-start gap-x-4 gap-y-3 px-4 py-3.5">
      <div className="min-w-0 flex-1 basis-60">
        <h3 className="font-medium text-text">{concept.name}</h3>
        <p className="text-sm text-muted">{conceptFacts(concept) || "not solved yet"}</p>
        {concept.chats.length > 0 && (
          <ul className="mt-1 flex flex-wrap gap-x-3 text-sm">
            {concept.chats.slice(0, 3).map((chat) => (
              <li key={chat.id} className="min-w-0 max-w-full truncate">
                <Link to={`/chat/${chat.id}`} className="text-text-soft underline decoration-line-strong underline-offset-2 hover:text-text">
                  {chat.title}
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
      <button
        type="button"
        className="btn-secondary btn-compact"
        disabled={Boolean(practice.busy)}
        onClick={() => practice.start(concept.name, language)}
        aria-label={`Practise ${concept.name}`}
      >
        <LuDumbbell aria-hidden="true" className="size-4" />
        {practice.busy === concept.name ? "Writing…" : "Practise"}
      </button>
    </li>
  );
}

function Section({ title, note, children }) {
  return (
    <section className="mt-10">
      <h2 className="font-mono text-lg font-bold text-text">{title}</h2>
      {note && <p className="mt-1 text-[15px] text-text-soft">{note}</p>}
      <div className="mt-4">{children}</div>
    </section>
  );
}

const list = "divide-y divide-line rounded-lg border border-line bg-surface";

export default function LearnPage() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [language, setLanguage] = useState(() => defaultPracticeLanguage(user?.profile));
  const practice = usePractice();
  const [dialog, confirm] = useConfirm();

  const load = () => {
    setError("");
    api
      .get("/learning")
      .then((res) => setData(res.data))
      .catch((err) => setError(errorMessage(err)));
  };
  useEffect(() => {
    document.title = "What you've learned | Dev Mate";
    load();
  }, []);

  const removeExercise = async ({ id, title }) => {
    const ok = await confirm({ title: "Delete this exercise?", body: `"${title}" and the code you wrote for it will be deleted. This can't be undone.` });
    if (!ok) return;
    try {
      await api.delete(`/learning/exercises/${id}`);
      load();
    } catch (err) {
      setError(errorMessage(err));
    }
  };

  const recurring = data?.concepts.filter((c) => c.recurring) ?? [];
  const others = data?.concepts.filter((c) => !c.recurring) ?? [];
  const empty = data && !data.concepts.length && !data.recaps.length && !data.exercises.length;

  return (
    <main className="min-h-dvh bg-bg px-4 py-6 sm:px-6">
      <div className="mx-auto max-w-[46rem] pb-16">
        <Link to="/chat" className="btn-ghost btn-compact -ml-3">
          <LuArrowLeft aria-hidden="true" className="size-4" /> Back to chat
        </Link>
        <h1 className="mt-6 font-mono text-[28px] font-bold leading-tight text-text">What you&apos;ve learned</h1>

        {error && (
          <div role="alert" className="mt-6 flex flex-wrap items-center gap-3 rounded-md border border-alert/30 bg-alert-soft px-3.5 py-2.5 text-[15px] text-alert">
            <span className="min-w-0 flex-1">{error}</span>
            <button type="button" className="btn-ghost btn-compact text-alert" onClick={load}>
              Try again
            </button>
          </div>
        )}

        {!data && !error && (
          <div role="status" aria-label="Loading" className="mt-8 space-y-4">
            <div className="skeleton h-16 rounded-lg" />
            <div className="skeleton h-16 rounded-lg" />
          </div>
        )}

        {empty && (
          <div className="mt-4 max-w-[34rem] text-text-soft">
            <p>
              Nothing here yet. At the end of a chat, press <strong className="font-medium text-text">What did I learn?</strong> and Dev Mate
              writes a short recap. The concepts it covers collect here, so you can see which ones keep coming back and practise them.
            </p>
            <Link to="/chat" className="btn-primary mt-6">
              Start a chat
            </Link>
          </div>
        )}

        {data?.concepts.length > 0 && (
          <>
            <fieldset className="mt-5 flex flex-wrap items-center gap-2">
              <legend className="sr-only">Language for exercises</legend>
              <span aria-hidden="true" className="mr-1 text-sm text-muted">
                Exercises in
              </span>
              {PRACTICE_LANGUAGES.map((l) => (
                <button
                  key={l.id}
                  type="button"
                  aria-pressed={language === l.id}
                  onClick={() => setLanguage(l.id)}
                  className={`rounded-md border px-3 py-1.5 text-sm transition-colors duration-[120ms] ${
                    language === l.id ? "border-amber bg-amber-soft text-text" : "border-line-strong text-text-soft hover:bg-raised hover:text-text"
                  }`}
                >
                  {l.label}
                </button>
              ))}
            </fieldset>
            <PracticeStatus practice={practice} />
          </>
        )}

        {recurring.length > 0 && (
          <Section title="Keeps coming back" note="These came up in more than one chat. That's normal, and they're the best ones to practise.">
            <ul className={list}>
              {recurring.map((c) => (
                <ConceptRow key={c.name} concept={c} practice={practice} language={language} />
              ))}
            </ul>
          </Section>
        )}

        {others.length > 0 && (
          <Section title={recurring.length ? "Also covered" : "Concepts"}>
            <ul className={list}>
              {others.map((c) => (
                <ConceptRow key={c.name} concept={c} practice={practice} language={language} />
              ))}
            </ul>
          </Section>
        )}

        {data?.exercises.length > 0 && (
          <Section title="Exercises">
            <ul className={list}>
              {data.exercises.map((e) => (
                <li key={e.id} className="flex items-center gap-2 py-1.5 pl-4 pr-2">
                  <Link to={`/learn/practice/${e.id}`} className="min-w-0 flex-1 rounded-md py-1.5">
                    <span className="block truncate text-text">{e.title}</span>
                    <span className="block truncate text-sm text-muted">
                      {e.concept} · {e.language === "python" ? "Python" : "JavaScript"}
                    </span>
                  </Link>
                  <span className={`flex shrink-0 items-center gap-1.5 text-sm ${e.solved ? "text-care" : "text-muted"}`}>
                    {e.solved && <LuCircleCheck aria-hidden="true" className="size-4" />}
                    {e.solvedAlone ? "Solved" : e.solved ? "Solved with help" : e.attempts ? "In progress" : "Not started"}
                  </span>
                  <button type="button" className="icon-btn" aria-label={`Delete exercise: ${e.title}`} title="Delete exercise" onClick={() => removeExercise(e)}>
                    <LuTrash2 />
                  </button>
                </li>
              ))}
            </ul>
          </Section>
        )}

        {data?.recaps.length > 0 && (
          <Section title="Recaps">
            <ul className={list}>
              {data.recaps.map((r) => (
                <li key={r.conversationId} className="px-4 py-3.5">
                  <Link to={`/chat/${r.conversationId}`} className="font-medium text-text underline decoration-line-strong underline-offset-2">
                    {r.title}
                  </Link>
                  <p className="mt-1 text-[15px] text-text-soft">
                    <InlineCode text={r.learned} />
                  </p>
                </li>
              ))}
            </ul>
          </Section>
        )}
      </div>
      {dialog}
    </main>
  );
}
