import { LuEye, LuFootprints, LuLightbulb, LuPuzzle } from "react-icons/lu";

// How much of the answer Dev Mate gives. The learner picks it, and can always step up:
// making "less help" a choice (not a wall) keeps people from going around the tutor.
export const HELP_LEVELS = [
  { id: "nudge", label: "Nudge", icon: LuFootprints, hint: "Where to look, and one question. No code." },
  { id: "hint", label: "Hint", icon: LuLightbulb, hint: "The idea of the fix, in words." },
  { id: "fill", label: "Fill the gap", icon: LuPuzzle, hint: "Most of the code; you write the key line." },
  { id: "show", label: "Show me", icon: LuEye, hint: "The full fix, then why it works." },
];

export const helpById = (id) => HELP_LEVELS.find((h) => h.id === id) ?? HELP_LEVELS[3];
export const nextHelp = (id) => {
  const i = HELP_LEVELS.findIndex((h) => h.id === id);
  return i >= 0 && i < HELP_LEVELS.length - 1 ? HELP_LEVELS[i + 1] : null;
};

// Next questions a beginner might not think to ask, per mode. `fill` puts the text in the box
// for the learner to finish instead of sending it.
export const FOLLOW_UPS = {
  mentor: [
    { text: "Show me an example" },
    { text: "Give me a small exercise to practise this" },
    { text: "What should I learn next?" },
  ],
  debug: [
    { text: "Why did this happen?" },
    { text: "How do I spot this kind of bug next time?" },
    { text: "Let me explain the fix back in my own words: ", fill: true },
  ],
  explain: [
    { text: "Explain it another way" },
    { text: "What's a common mistake with this?" },
    { text: "Let me explain it back in my own words: ", fill: true },
  ],
  review: [
    { text: "Which change matters most?" },
    { text: "Show the whole improved version" },
    { text: "What should I practise to write this better?" },
  ],
};

export const FEEDBACK_REASONS = [
  { id: "too-long", label: "Too long" },
  { id: "too-hard", label: "Too hard to follow" },
  { id: "wrong", label: "It's wrong" },
  { id: "gave-away", label: "Gave away the answer" },
  { id: "other", label: "Something else" },
];

const ERROR_LINE =
  /Traceback \(most recent call last\)|^\s+at .+[:(]\d+|^\s*File ".+", line \d+|\b\w*(Error|Exception)\b: |error(\[E\d+\])?:|Uncaught |Segmentation fault|undefined reference|cannot find symbol|NullPointerException/m;

/** True when pasted text looks like an error message or stack trace. */
export const looksLikeError = (text = "") => ERROR_LINE.test(text);

/** A learner profile with every field present, for the profile forms. */
export const emptyProfile = (p = {}) => ({
  level: p.level ?? null,
  languages: p.languages ?? [],
  goal: p.goal ?? null,
  replyLanguage: p.replyLanguage ?? "",
  defaultHelp: p.defaultHelp ?? "show",
});
