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

function HeroExchange() {
  return (
    <figure
      aria-label="Example conversation with Dev Mate"
      className="relative rounded-2xl border border-line bg-sheet p-5 shadow-[0_1px_0_var(--color-line),0_24px_48px_-24px_rgba(23,38,74,0.25)] sm:p-7"
    >
      <div className="ml-auto max-w-[85%] rounded-xl rounded-br-sm bg-marker-soft px-4 py-3 text-[15px] leading-relaxed">
        been stuck for 2 hours. why does my loop print 5 five times?? i feel so dumb
      </div>

      <div className="mt-6 flex items-center gap-2 text-sm font-semibold">
        <Logo withName={false} className="[&_svg]:size-5" /> Dev Mate
      </div>
      <div className="answer mt-2">
        <p className="rounded-lg bg-care-soft px-3 py-2 text-care">
          Two hours on one bug is draining, and this exact one catches nearly everyone, so you're in good company.
        </p>
        <p>
          The cause: <code>var</code> gives the whole loop one shared <code>i</code>. By the time the timers run,
          it's already 5. Use <code>let</code> to get a fresh <code>i</code> each time round:
        </p>
      </div>
      <pre className="mt-3 overflow-x-auto rounded-lg bg-slate px-4 py-3.5 font-mono text-[13.5px] leading-[1.65] text-[#d6deeb]">
        <code>
          <span className="text-[#7f8ba5]">{"// one line changes"}</span>
          {"\n"}
          <span className="text-[#c792ea]">for</span> (
          <span className="code-mark text-ink">let</span> i = <span className="text-[#f78c6c]">0</span>; i &lt;{" "}
          <span className="text-[#f78c6c]">5</span>; i++) {"{"}
          {"\n"}
          {"  "}setTimeout(() =&gt; console.<span className="text-[#82aaff]">log</span>(i), <span className="text-[#f78c6c]">100</span>);
          {"\n"}
          {"}"}
        </code>
      </pre>
    </figure>
  );
}

export default function Landing() {
  const { user } = useAuth();

  return (
    <div className="graph-paper min-h-dvh">
      <header className="mx-auto flex max-w-6xl items-center justify-between px-5 py-5 sm:px-8">
        <Link to="/" aria-label="Dev Mate home">
          <Logo />
        </Link>
        <nav className="flex items-center gap-1.5">
          {user ? (
            <Link to="/chat" className="btn-marker">
              Open your chats
            </Link>
          ) : (
            <>
              <Link to="/login" className="btn-ghost">
                Log in
              </Link>
              <Link to="/signup" className="btn-marker">
                Sign up free
              </Link>
            </>
          )}
        </nav>
      </header>

      <main>
        <section className="mx-auto grid max-w-6xl items-center gap-12 px-5 pb-20 pt-8 sm:px-8 lg:grid-cols-[1.05fr_1fr] lg:gap-16 lg:pt-16 [&>*]:min-w-0">
          <div>
            <h1 className="text-[clamp(2.6rem,6vw,4.6rem)] font-black leading-[0.98] tracking-[-0.035em]">
              Stuck on code? Ask the way you'd ask a friend.
            </h1>
            <p className="mt-6 max-w-[34rem] text-lg leading-relaxed text-ink-soft">
              Dev Mate is a coding mentor for beginners. It explains bugs step by step, writes example code with
              comments, and notices when you're having a rough day.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link to={user ? "/chat" : "/signup"} className="btn-marker px-5 py-3 text-base">
                {user ? "Open your chats" : "Create a free account"}
              </Link>
              {!user && (
                <Link to="/login" className="btn-ghost px-5 py-3 text-base">
                  I have an account
                </Link>
              )}
            </div>
          </div>
          <HeroExchange />
        </section>

        <section className="border-y border-line bg-sheet">
          <div className="mx-auto max-w-6xl px-5 py-16 sm:px-8 lg:py-20">
            <h2 className="max-w-xl text-3xl font-extrabold tracking-tight sm:text-4xl">
              Pick the kind of help you need
            </h2>
            <p className="mt-3 max-w-xl text-ink-soft">
              Switch modes at any point in a conversation. Each one changes how Dev Mate answers.
            </p>
            <dl className="mt-10 divide-y divide-line border-y border-line">
              {MODES.map(({ id, label, icon: Icon }) => (
                <div key={id} className="grid gap-2 py-6 md:grid-cols-[12rem_1fr_1.1fr] md:gap-8">
                  <dt className="flex items-center gap-2.5 text-lg font-bold">
                    <Icon className="size-5 text-ink-soft" aria-hidden="true" />
                    {label}
                  </dt>
                  <dd className="text-ink-soft">{MODE_DETAIL[id]}</dd>
                  <dd className="font-mono text-[13.5px] leading-relaxed text-pencil">{MODE_EXAMPLES[id]}</dd>
                </div>
              ))}
            </dl>
          </div>
        </section>

        <section className="mx-auto grid max-w-6xl gap-10 px-5 py-16 sm:px-8 lg:grid-cols-2 lg:py-24 [&>*]:min-w-0">
          <div>
            <h2 className="text-3xl font-extrabold tracking-tight sm:text-4xl">It checks in, not just checks code</h2>
            <p className="mt-4 max-w-lg text-lg leading-relaxed text-ink-soft">
              Learning to code means a lot of being stuck. When a message sounds frustrated or self-doubting, Dev Mate
              says so plainly, suggests a smaller next step, and then helps with the bug. When you're fine, it gets
              straight to the code.
            </p>
          </div>
          <figure aria-label="Example check-in" className="self-center rounded-2xl border border-line bg-sheet p-5 sm:p-6">
            <div className="ml-auto max-w-[85%] rounded-xl rounded-br-sm bg-marker-soft px-4 py-3 text-[15px] leading-relaxed">
              everyone in my course gets recursion except me. maybe i'm not cut out for this
            </div>
            <div className="mt-5 flex items-center gap-2 text-sm font-semibold">
              <Logo withName={false} className="[&_svg]:size-5" /> Dev Mate
            </div>
            <p className="mt-2 rounded-lg bg-care-soft px-3 py-2 text-[15px] leading-relaxed text-care">
              Recursion is one of the ideas that clicks late for a lot of people, and struggling with it says nothing
              about whether you belong here. Let's shrink it: we'll trace one tiny function by hand, three calls deep.
            </p>
          </figure>
        </section>
      </main>

      <footer className="border-t border-line bg-sheet">
        <div className="mx-auto flex max-w-6xl flex-col gap-2 px-5 py-8 text-sm text-pencil sm:flex-row sm:items-center sm:justify-between sm:px-8">
          <Logo className="[&_span]:text-base" />
          <p>Answers come from Google Gemini and can be wrong. Run the code before you rely on it.</p>
        </div>
      </footer>
    </div>
  );
}
