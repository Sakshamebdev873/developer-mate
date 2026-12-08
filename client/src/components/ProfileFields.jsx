import { HELP_LEVELS } from "../lib/learning";

const LEVEL_OPTIONS = [
  { id: "new", label: "I've never coded, or just started" },
  { id: "some", label: "I know the basics" },
  { id: "comfortable", label: "I'm comfortable and want to go further" },
];
const GOAL_OPTIONS = [
  { id: "school", label: "A course or school" },
  { id: "job", label: "Getting a job" },
  { id: "hobby", label: "My own projects" },
  { id: "other", label: "Something else" },
];
const LANGUAGE_OPTIONS = ["Python", "JavaScript", "TypeScript", "Java", "C", "C++", "C#", "HTML/CSS", "SQL", "Go"];

const chip = (on) =>
  `rounded-md border px-3 py-1.5 text-sm transition-colors duration-[120ms] ${
    on ? "border-amber bg-amber-soft text-text" : "border-line-strong text-text-soft hover:bg-raised hover:text-text"
  }`;

/** The learner-profile questions, shared by the first-run dialog and Settings. Controlled: `value` + a state setter `onChange`. */
export default function ProfileFields({ value, onChange, showHelp = true }) {
  // `onChange` is a state setter, so updates are functional: quick clicks never overwrite each other.
  const set = (key, v) => onChange((prev) => ({ ...prev, [key]: v }));
  const toggleLanguage = (lang) =>
    onChange((prev) => ({
      ...prev,
      languages: prev.languages.includes(lang) ? prev.languages.filter((l) => l !== lang) : [...prev.languages, lang],
    }));

  return (
    <div className="space-y-5">
      <fieldset>
        <legend className="field-label">How much have you coded?</legend>
        <div className="flex flex-wrap gap-2">
          {LEVEL_OPTIONS.map((o) => (
            <button key={o.id} type="button" aria-pressed={value.level === o.id} className={chip(value.level === o.id)} onClick={() => set("level", o.id)}>
              {o.label}
            </button>
          ))}
        </div>
      </fieldset>

      <fieldset>
        <legend className="field-label">Which languages are you using? Pick any.</legend>
        <div className="flex flex-wrap gap-2">
          {LANGUAGE_OPTIONS.map((lang) => {
            const on = value.languages.includes(lang);
            return (
              <button key={lang} type="button" aria-pressed={on} className={chip(on)} onClick={() => toggleLanguage(lang)}>
                {lang}
              </button>
            );
          })}
        </div>
      </fieldset>

      <fieldset>
        <legend className="field-label">What are you learning for?</legend>
        <div className="flex flex-wrap gap-2">
          {GOAL_OPTIONS.map((o) => (
            <button key={o.id} type="button" aria-pressed={value.goal === o.id} className={chip(value.goal === o.id)} onClick={() => set("goal", o.id)}>
              {o.label}
            </button>
          ))}
        </div>
      </fieldset>

      <div>
        <label htmlFor="reply-language" className="field-label">
          Explain things in (optional)
        </label>
        <input
          id="reply-language"
          className="field"
          maxLength={40}
          placeholder="English"
          value={value.replyLanguage}
          onChange={(e) => set("replyLanguage", e.target.value)}
          aria-describedby="reply-language-hint"
        />
        <p id="reply-language-hint" className="mt-1.5 text-[13px] text-muted">
          For example Hindi or Español. Code and technical terms stay in English, with a short explanation.
        </p>
      </div>

      {showHelp && (
        <fieldset>
          <legend className="field-label">New chats start at this help level</legend>
          <div className="grid gap-2 sm:grid-cols-2">
            {HELP_LEVELS.map((h) => (
              <button
                key={h.id}
                type="button"
                aria-pressed={value.defaultHelp === h.id}
                className={`${chip(value.defaultHelp === h.id)} text-left`}
                onClick={() => set("defaultHelp", h.id)}
              >
                <span className="block font-medium text-text">{h.label}</span>
                <span className="block text-xs text-muted">{h.hint}</span>
              </button>
            ))}
          </div>
          <p className="mt-1.5 text-[13px] text-muted">
            Less help means more thinking on your side, which is how it sticks. You can always ask for more.
          </p>
        </fieldset>
      )}
    </div>
  );
}
