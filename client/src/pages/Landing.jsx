import { useEffect } from "react";
import { Link } from "react-router-dom";
import Logo from "../components/Logo";
import { MODES } from "../lib/modes";
import { useAuth } from "../context/AuthContext";

const MODE_EXAMPLES = {
  mentor: "“I finished a to-do app tutorial. What should I build on my own?”",
  debug: "“TypeError: Cannot read properties of undefined (reading 'map'). Here's my component…”",
  explain: "“What does this regex actually match? /^\\d{3}-\\d{4}$/”",
  review: "“Is this a good way to check if a number is prime? Be honest.”",
};

const MODE_DETAIL = {
  mentor: "Ask questions, get commented example code, and figure out what to learn next.",
  debug: "Finds the likely cause, shows the smallest fix, and explains how to spot it next time.",
  explain: "Walks through code or a concept in order, in plain words, without rewriting your work.",
  review: "Starts with what works, then lists real issues by importance, with a corrected version.",
};

const FACTS = [
  ["answers", "step by step"],
  ["code", "commented"],
  ["tone", "patient"],
];

const container = "mx-auto w-full max-w-[1160px] px-5 sm:px-10";

/** "you ›" / "devmate ›" speaker labels inside the static examples. */
function Speaker({ children }) {
  return (
    <p className="font-mono text-xs text-muted">
      {children}
      <span className="text-amber"> ›</span>
    </p>
  );
}

/** A static copy of the chat UI. Everything in it is decorative: nothing is focusable. */
function HeroExchange() {
  return (
    <figure
      aria-label="Example conversation with Dev Mate"
      className="min-w-0 overflow-hidden rounded-lg border border-line bg-surface"
    >
      <div className="flex overflow-x-auto border-b border-line px-2 pt-2" aria-hidden="true">
        {MODES.map(({ id }) => (
          <span
            key={id}
            className={`shrink-0 rounded-t-md px-3 py-2 font-mono text-[13px] ${
              id === "debug" ? "bg-raised text-text shadow-[inset_0_-2px_0_var(--color-amber)]" : "text-muted"
            }`}
          >
            {id}
          </span>
        ))}
      </div>

      <div className="space-y-5 p-5 sm:p-6">
        <div>
          <Speaker>you</Speaker>
          <p className="mt-1.5 font-mono text-sm leading-relaxed text-text">
            been stuck for 2 hours. why does my loop print 5 five times?? i feel so dumb
          </p>
        </div>

        <div>
          <Speaker>devmate</Speaker>
          <div className="answer mt-2">
            <p className="care-line">Two hours on one bug is draining, and this one catches nearly everyone.</p>
            <p>
              The cause: <code>var</code> gives the whole loop one shared <code>i</code>. Use <code>let</code> to get a
              fresh one each time round:
            </p>
          </div>
          <pre className="thin-scroll mt-3 overflow-x-auto rounded-md border border-line bg-code-bg px-4 py-3.5 font-mono text-[13.5px] leading-[1.7] text-[#d6d3c9]">
            <code>
              <span className="text-muted">{"// one word changes"}</span>
              {"\n"}
              <span className="text-[#c9a0dc]">for</span> (
              <span className="rounded-sm bg-amber px-1 text-on-amber">let</span> i ={" "}
              <span className="text-[#e8b77a]">0</span>; i &lt; <span className="text-[#e8b77a]">5</span>; i++) {"{"}
              {"\n"}
              {"  "}
              <span className="text-[#8fc1e3]">setTimeout</span>(() =&gt; console.<span className="text-[#8fc1e3]">log</span>(i),{" "}
              <span className="text-[#e8b77a]">100</span>);
              {"\n"}
              {"}"}
            </code>
          </pre>
        </div>
      </div>

      <div
        aria-hidden="true"
        className="flex items-center justify-between gap-3 border-t border-line px-5 py-3.5 font-mono text-[13px] text-muted sm:px-6"
      >
        <span className="truncate">
          <span className="text-amber">›</span> paste your error and the code…
        </span>
        <span className="shrink-0 rounded-sm border border-line-strong px-1.5 py-px text-xs">⏎ send</span>
      </div>
    </figure>
  );
}

export default function Landing() {
  const { user } = useAuth();

  useEffect(() => {
    document.title = "Dev Mate: a coding mentor for beginners";
  }, []);

  return (
    <div className="min-h-dvh bg-bg">
      <header className="border-b border-line">
        <div className={`${container} flex items-center justify-between gap-4 py-5`}>
          <Link to="/" aria-label="Dev Mate home" className="rounded-md">
            <Logo />
          </Link>
          <nav aria-label="Main" className="flex items-center gap-1 font-mono text-[13px]">
            <a href="#modes" className="btn-ghost btn-compact hidden text-[13px] sm:inline-flex">
              modes
            </a>
            <a href="#how-it-answers" className="btn-ghost btn-compact hidden text-[13px] sm:inline-flex">
              how it answers
            </a>
            {user ? (
              <Link to="/chat" className="btn-primary btn-compact ml-2 text-[13px]">
                Open your chats
              </Link>
            ) : (
              <>
                <Link to="/login" className="btn-ghost btn-compact text-[13px]">
                  log in
                </Link>
                <Link to="/signup" className="btn-primary btn-compact ml-1 text-[13px]">
                  sign up →
                </Link>
              </>
            )}
          </nav>
        </div>
      </header>

      <main>
        {/* Hero */}
        <section className="border-b border-line">
          <div className={`${container} flex flex-col gap-14 pb-16 pt-14 lg:flex-row lg:items-center lg:pt-[72px]`}>
            <div className="min-w-0 lg:flex-[1_1_440px]">
              <p className="font-mono text-[13px] text-amber">{"// coding mentor for beginners"}</p>
              <h1 className="mt-4 font-mono text-[clamp(2.25rem,5vw,3.25rem)] font-bold leading-[1.08] tracking-[-0.02em] text-text">
                Stuck on code?
                <br />
                Ask like you&apos;d ask a friend.
              </h1>
              <p className="mt-6 max-w-[470px] text-lg leading-relaxed text-text-soft">
                Dev Mate explains bugs step by step, writes example code with comments, and notices when you&apos;re
                having a rough day.
              </p>
              <div className="mt-8 flex flex-wrap gap-3">
                {user ? (
                  <Link to="/chat" className="btn-primary">
                    Open your chats
                  </Link>
                ) : (
                  <>
                    <Link to="/signup" className="btn-primary">
                      $ create free account
                    </Link>
                    <Link to="/login" className="btn-secondary">
                      I have an account
                    </Link>
                  </>
                )}
              </div>
              {!user && <p className="mt-3 text-[13px] text-muted">Free for people 18 and over.</p>}
              <dl className="mt-10 grid max-w-[470px] grid-cols-3 border-t border-line">
                {FACTS.map(([term, value], i) => (
                  <div key={term} className={`pt-4 ${i ? "border-l border-line pl-4" : "pr-4"}`}>
                    <dt className="font-mono text-xs text-muted">{term}</dt>
                    <dd className="mt-1 text-sm text-text sm:text-[15px]">{value}</dd>
                  </div>
                ))}
              </dl>
            </div>
            <div className="min-w-0 lg:flex-[1_1_460px]">
              <HeroExchange />
            </div>
          </div>
        </section>

        {/* Modes */}
        <section id="modes" aria-labelledby="modes-title" className="scroll-mt-4 border-b border-line">
          <div className={`${container} py-16 lg:py-[72px]`}>
            <h2 id="modes-title" className="font-mono text-[22px] font-bold leading-snug text-text">
              $ devmate --mode
            </h2>
            <p className="mt-2 max-w-xl text-text-soft">
              Switch modes at any point in a conversation. Each one changes how Dev Mate answers.
            </p>
            <ul className="mt-10 grid gap-px overflow-hidden rounded-lg border border-line bg-line sm:grid-cols-2 lg:grid-cols-4">
              {MODES.map(({ id }, i) => (
                <li key={id} className="flex flex-col gap-3 bg-bg p-[22px]">
                  <h3 className="font-mono text-sm text-amber">
                    {String(i + 1).padStart(2, "0")} {id}
                  </h3>
                  <p className="text-[15px] leading-relaxed text-text-soft">{MODE_DETAIL[id]}</p>
                  <p className="mt-auto font-mono text-[13px] leading-relaxed text-muted">{MODE_EXAMPLES[id]}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* How it answers */}
        <section id="how-it-answers" aria-labelledby="how-title" className="scroll-mt-4 border-b border-line">
          <div className={`${container} grid gap-10 py-16 lg:grid-cols-2 lg:items-center lg:gap-14 lg:py-[72px]`}>
            <div className="min-w-0">
              <h2 id="how-title" className="font-mono text-[22px] font-bold leading-snug text-text">
                It checks in, not just checks code
              </h2>
              <p className="mt-4 max-w-lg text-lg leading-relaxed text-text-soft">
                Learning to code means a lot of being stuck. When a message sounds frustrated or self-doubting, Dev Mate
                says so plainly, suggests a smaller next step, and then helps with the bug. When you&apos;re fine, it
                gets straight to the code.
              </p>
            </div>
            <figure aria-label="Example check-in" className="min-w-0 space-y-5 rounded-lg border border-line bg-surface p-5 sm:p-6">
              <div>
                <Speaker>you</Speaker>
                <p className="mt-1.5 font-mono text-sm leading-relaxed text-text">
                  everyone in my course gets recursion except me. maybe i&apos;m not cut out for this
                </p>
              </div>
              <div>
                <Speaker>devmate</Speaker>
                <div className="answer mt-2">
                  <p className="care-line">
                    Recursion is one of the ideas that clicks late for a lot of people, and struggling with it says
                    nothing about whether you belong here.
                  </p>
                  <p>Let&apos;s shrink it: we&apos;ll trace one tiny function by hand, three calls deep.</p>
                </div>
              </div>
            </figure>
          </div>
        </section>
      </main>

      <footer>
        <div className={`${container} flex flex-col gap-3 py-8 text-[13px] text-muted sm:flex-row sm:items-center sm:justify-between`}>
          <p>Answers come from Google Gemini and can be wrong. Run the code before you rely on it.</p>
          <p className="flex shrink-0 items-center gap-4">
            <span>© {new Date().getFullYear()} Dev Mate</span>
            <Link to="/privacy" className="hover:text-text">
              privacy
            </Link>
            {!user && (
              <>
                <Link to="/login" className="hover:text-text">
                  log in
                </Link>
                <Link to="/signup" className="hover:text-text">
                  sign up
                </Link>
              </>
            )}
          </p>
        </div>
      </footer>
    </div>
  );
}
