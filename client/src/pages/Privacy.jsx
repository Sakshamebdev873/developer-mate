import { useEffect } from "react";
import { Link } from "react-router-dom";
import Logo from "../components/Logo";

const STORED = [
  ["Account", "Your name, email, a bcrypt hash of your password (never the password itself), when you confirmed you're 18 or older, and the learner profile you fill in."],
  ["Chats", "Every message you send and every reply, with the mode and help level, the Gemini model version that wrote it, token counts, and any rating or quiz answer you give."],
  ["Learning", "The recaps and concepts Dev Mate writes about your chats, and your practice exercises with the code you wrote for them."],
  ["Usage", "How many messages you send each day and how many Gemini tokens they used, so daily limits and costs can be kept in check."],
  ["Session", "One cookie that keeps you logged in for up to 7 days. No tracking or advertising cookies."],
];

const SENT = [
  "The text of your chat (the recent part of it), your learner profile and Dev Mate's instructions, to write each reply.",
  "Your first message in a chat, to write its title.",
  "One reply and the question before it, when you press \"Check my understanding\".",
  "The recent part of a chat, when you press \"What did I learn?\", and the name of a concept, when you ask for an exercise on it. The names of concepts from your earlier chats go along with your messages, so Dev Mate can spot ones that keep coming back.",
];

export default function Privacy() {
  useEffect(() => {
    document.title = "Privacy | Dev Mate";
  }, []);

  return (
    <main className="min-h-dvh bg-bg px-5 py-12">
      <article className="mx-auto max-w-[44rem]">
        <Link to="/" aria-label="Dev Mate home" className="inline-block rounded-md">
          <Logo />
        </Link>
        <p className="mt-10 font-mono text-xs text-amber">~/privacy</p>
        <h1 className="mt-2 font-mono text-[28px] font-bold leading-tight text-text">What Dev Mate stores, and who sees it</h1>
        <p className="mt-3 text-text-soft">
          Dev Mate is for people 18 and over. It runs on Google&apos;s Gemini API, whose terms allow adult users only.
        </p>

        <h2 className="mt-10 font-mono text-lg font-bold text-text">Stored in Dev Mate&apos;s database</h2>
        <dl className="mt-4 space-y-4">
          {STORED.map(([term, text]) => (
            <div key={term}>
              <dt className="font-medium text-text">{term}</dt>
              <dd className="mt-0.5 text-text-soft">{text}</dd>
            </div>
          ))}
        </dl>

        <h2 className="mt-10 font-mono text-lg font-bold text-text">Sent to Google (Gemini API)</h2>
        <ul className="mt-4 list-disc space-y-2 pl-5 text-text-soft">
          {SENT.map((s) => (
            <li key={s}>{s}</li>
          ))}
        </ul>
        <p className="mt-4 text-text-soft">
          Google processes this under the{" "}
          <a className="text-amber underline underline-offset-2" href="https://ai.google.dev/gemini-api/terms" target="_blank" rel="noopener noreferrer">
            Gemini API terms
          </a>
          . On Google&apos;s unpaid tier, Google may use prompts and replies to improve its products, and people may review them;
          on the paid tier it doesn&apos;t. Don&apos;t paste passwords, API keys or other secrets into a chat.
        </p>

        <h2 className="mt-10 font-mono text-lg font-bold text-text">Running code</h2>
        <p className="mt-4 text-text-soft">
          &quot;Run&quot; runs code in your own browser, in an isolated sandbox. Python is downloaded from jsDelivr&apos;s CDN the first time.
          &quot;Visualize&quot; opens the code on pythontutor.com, a separate service, in a new tab.
        </p>

        <h2 className="mt-10 font-mono text-lg font-bold text-text">Deleting it</h2>
        <ul className="mt-4 list-disc space-y-2 pl-5 text-text-soft">
          <li>Deleting a chat hides it straight away; you can undo for a few seconds. It is removed for good after 30 days.</li>
          <li>Deleting a chat also removes its recap and concepts. Practice exercises are deleted one by one, on the &quot;What you&apos;ve learned&quot; page.</li>
          <li>&quot;Delete all chats&quot; removes every chat at once, permanently. &quot;Delete account&quot; (in Settings) removes everything, exercises included.</li>
          <li>Settings → &quot;Download all my data&quot; gives you a copy of everything above as JSON.</li>
        </ul>

        <p className="mt-12">
          <Link to="/" className="btn-secondary">
            Back to Dev Mate
          </Link>
        </p>
      </article>
    </main>
  );
}
