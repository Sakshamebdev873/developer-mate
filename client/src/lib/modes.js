import { LuBug, LuGraduationCap, LuListChecks, LuSparkles } from "react-icons/lu";

export const MODES = [
  {
    id: "mentor",
    label: "Mentor",
    icon: LuGraduationCap,
    hint: "Questions, examples, what to learn next",
    placeholder: "Ask anything about code…",
    starter: "I know basic JavaScript. What should I build next to get better?",
  },
  {
    id: "debug",
    label: "Debug",
    icon: LuBug,
    hint: "Paste the error and the code",
    placeholder: "Paste your error message and the code that causes it…",
    starter: "My Python script says IndexError: list index out of range. What does that mean?",
  },
  {
    id: "explain",
    label: "Explain",
    icon: LuSparkles,
    hint: "Walk through code or a concept",
    placeholder: "Paste code or name a concept to explain…",
    starter: "Explain what async and await do in JavaScript, like I'm new to it.",
  },
  {
    id: "review",
    label: "Review",
    icon: LuListChecks,
    hint: "Feedback on code you wrote",
    placeholder: "Paste code you'd like reviewed…",
    starterTitle: "Review my isEven function",
    starter: "Review this function:\n\nfunction isEven(n) {\n  if (n % 2 == 0) { return true } else { return false }\n}",
  },
];

export const modeById = (id) => MODES.find((m) => m.id === id) ?? MODES[0];
