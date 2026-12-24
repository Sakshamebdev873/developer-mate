import { api } from "./api";
import { isRunnerFailure, runCode } from "./runner";

export const PRACTICE_LANGUAGES = [
  { id: "python", label: "Python" },
  { id: "javascript", label: "JavaScript" },
];

/** The language exercises start in: the first one in the learner's profile that can run in the browser. */
export const defaultPracticeLanguage = (profile) =>
  (profile?.languages ?? []).map((l) => l.toLowerCase()).find((l) => PRACTICE_LANGUAGES.some((p) => p.id === l)) ?? "python";

const MARK = "@@devmate-check@@";

// The checks are embedded as a JSON string literal, which both languages can read. JSON leaves
// U+2028/9 unescaped; escape them so the literal always stays on one line.
const literal = (checks) =>
  JSON.stringify(JSON.stringify(checks)).replace(/[\u2028\u2029]/g, (c) => `\\u${c.charCodeAt(0).toString(16)}`);

const PYTHON_HARNESS = `
def __dm_run(__dm_scope):
    import json
    for __dm_c in json.loads(CHECKS):
        try:
            __dm_got = eval(__dm_c["call"], __dm_scope)
            __dm_want = eval(__dm_c["expected"], __dm_scope)
            __dm_r = {"ok": bool(isinstance(__dm_got, bool) == isinstance(__dm_want, bool) and __dm_got == __dm_want), "got": repr(__dm_got)[:300]}
        except Exception as __dm_e:
            __dm_r = {"ok": False, "error": (type(__dm_e).__name__ + ": " + str(__dm_e))[:300]}
        print("\\n${MARK}" + json.dumps(__dm_r))
__dm_run(globals())
`;

// Direct eval, so the checks can see functions declared with const or let in the learner's code.
const JS_HARNESS = `
;{
  const __dmSame = (a, b) => {
    if (Object.is(a, b) || a === b) return true;
    if (typeof a !== "object" || typeof b !== "object" || !a || !b || Array.isArray(a) !== Array.isArray(b)) return false;
    const k = Object.keys(a);
    return k.length === Object.keys(b).length && k.every((x) => Object.hasOwn(b, x) && __dmSame(a[x], b[x]));
  };
  const __dmShow = (v) => {
    if (typeof v === "function") return "a function";
    if (typeof v === "number") return String(v); // JSON turns NaN into null
    try { return JSON.stringify(v) ?? String(v); } catch { return String(v); }
  };
  for (const __dmC of JSON.parse(CHECKS)) {
    let __dmR;
    try {
      const __dmGot = eval("(" + __dmC.call + ")");
      const __dmWant = eval("(" + __dmC.expected + ")");
      __dmR = { ok: __dmSame(__dmGot, __dmWant), got: __dmShow(__dmGot).slice(0, 300) };
    } catch (e) {
      __dmR = { ok: false, error: String(e && e.name ? e.name + ": " + e.message : e).slice(0, 300) };
    }
    console.log("\\n${MARK}" + JSON.stringify(__dmR));
  }
}
`;

/** The learner's code followed by the checks, so line numbers in errors still match what they wrote. */
export const buildCheckProgram = (language, code, checks) =>
  `${code}\n${(language === "python" ? PYTHON_HARNESS : JS_HARNESS).replace("CHECKS", () => literal(checks))}`;

/** Splits a run's output into the check results and whatever the learner's own code printed. */
export function parseCheckOutput(output = "") {
  const results = [];
  const printed = [];
  for (const line of output.split("\n")) {
    if (!line.startsWith(MARK)) {
      printed.push(line);
      continue;
    }
    if (printed.at(-1) === "") printed.pop(); // the line break the harness prints before each result
    try {
      results.push(JSON.parse(line.slice(MARK.length)));
    } catch {
      /* output was cut off mid-line; the missing result is reported by checkCode */
    }
  }
  return { results, printed: printed.join("\n").trim() };
}

/**
 * Runs code against an exercise's checks in the browser sandbox.
 * Returns { passed, results: [{ ok, got?, error? }], printed, error, runnerFailed }.
 */
export async function checkCode({ language, code, checks, onUpdate }) {
  const run = await runCode({ language, code: buildCheckProgram(language, code, checks), onUpdate });
  const { results, printed } = parseCheckOutput(run.output);
  let error = run.error ?? null;
  if (!error && results.length < checks.length) {
    error = "The checks didn't finish. Remove any top-level return, or print less, then try again.";
  }
  return {
    passed: !error && results.length === checks.length && results.every((r) => r.ok),
    results,
    printed,
    error,
    runnerFailed: isRunnerFailure(error),
  };
}

/** A usable exercise has a solution that passes its own checks and a starter that doesn't. */
async function isSound({ language, solution, starter, checks }, onUpdate) {
  const solved = await checkCode({ language, code: solution, checks, onUpdate });
  if (solved.runnerFailed) throw new Error(solved.error);
  if (!solved.passed) return false;
  return !(await checkCode({ language, code: starter, checks, onUpdate })).passed;
}

/**
 * Asks for an exercise and proves it works before the learner sees it: AI-written exercises
 * sometimes have wrong expected values. A broken one is replaced once, free of charge.
 */
export async function createExercise({ concept, language, onStatus = () => {} }) {
  onStatus("Writing an exercise…");
  let { data } = await api.post("/learning/exercises", { concept, language });
  for (let attempt = 0; ; attempt++) {
    const { exercise } = data;
    onStatus("Testing the exercise…");
    const sound = await isSound(exercise, ({ status }) => /^Loading/.test(status ?? "") && onStatus(status));
    if (sound) {
      await api.patch(`/learning/exercises/${exercise.id}`, { verified: true });
      return exercise.id;
    }
    if (attempt > 0) throw new Error("Dev Mate couldn't write an exercise that works for this one. Try again, or pick another concept.");
    onStatus("That one had a mistake in it. Writing another…");
    ({ data } = await api.post("/learning/exercises", { replaces: exercise.id }));
  }
}

/** The chat message for "Ask Dev Mate" on an exercise. */
export function helpPrompt({ exercise, code, result }) {
  const failing = result?.results
    ?.map((r, i) => (r.ok ? null : `${exercise.checks[i].call} should return ${exercise.checks[i].expected}, but ${r.error ? `raised ${r.error}` : `I got ${r.got}`}`))
    .filter(Boolean);
  const problem = result?.error ? `Error:\n\`\`\`\n${result.error}\n\`\`\`` : failing?.length ? `What fails:\n${failing.map((f) => `- ${f}`).join("\n")}` : "";
  return [`I'm practising ${exercise.concept}. The task:\n\n${exercise.task}`, `My code so far:\n\n\`\`\`${exercise.language}\n${code}\n\`\`\``, problem, "Where should I look?"]
    .filter(Boolean)
    .join("\n\n");
}
