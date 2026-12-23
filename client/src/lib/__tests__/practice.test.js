import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("../api", () => ({ api: { post: vi.fn(), patch: vi.fn(async () => ({})) } }));
// Runs JavaScript the way public/runner.html does: an async function with console.log captured.
vi.mock("../runner", async (original) => ({
  ...(await original()),
  runCode: vi.fn(async ({ code }) => {
    let output = "";
    const console = { log: (...a) => (output += `${a.join(" ")}\n`) };
    try {
      const AsyncFunction = Object.getPrototypeOf(async function () {}).constructor;
      await new AsyncFunction("console", code)(console);
      return { output, error: null };
    } catch (e) {
      return { output, error: `${e.name}: ${e.message}` };
    }
  }),
}));

const { api } = await import("../api");
const { runCode } = await import("../runner");
const { buildCheckProgram, checkCode, createExercise, defaultPracticeLanguage, helpPrompt } = await import("../practice");

const checks = [
  { call: "last([1, 2])", expected: "2" },
  { call: "last([])", expected: "null" },
];
const check = (code, c = checks) => checkCode({ language: "javascript", code, checks: c });

beforeEach(() => vi.clearAllMocks());

describe("checkCode", () => {
  it("passes a right answer, declared with const, and keeps what it printed", async () => {
    const r = await check('const last = (a) => { console.log("hi"); return a.at(-1) ?? null; };');
    expect(r).toMatchObject({ passed: true, error: null });
    expect(r.printed).toBe("hi\nhi");
  });

  it("reports what a wrong answer returned, and errors per check", async () => {
    const wrong = await check("function last(a) { return a[0]; }");
    expect(wrong.passed).toBe(false);
    expect(wrong.results).toEqual([{ ok: false, got: "1" }, { ok: false, got: "undefined" }]);
    const throws = await check("function last(a) { return a.nope(); }");
    expect(throws.results[0].error).toMatch(/TypeError/);
  });

  it("compares objects by value and tells types apart", async () => {
    const f = "const f = () => ({ b: [1], a: 2 });";
    expect((await check(f, [{ call: "f()", expected: "{ a: 2, b: [1] }" }])).passed).toBe(true);
    expect((await check(f, [{ call: "f()", expected: "{ a: '2', b: [1] }" }])).passed).toBe(false);
  });

  it("doesn't pass on a syntax error or a top-level return", async () => {
    expect((await check("function last( {")).error).toMatch(/SyntaxError/);
    const early = await check("function last(a) { return a.at(-1) ?? null; }\nreturn;");
    expect(early.passed).toBe(false);
    expect(early.error).toMatch(/didn't finish/);
  });

  it("keeps the learner's line numbers and escapes quotes in checks", () => {
    const program = buildCheckProgram("python", "x = 1", [{ call: 'f("a\\"b $&")', expected: "'c'" }]);
    expect(program.startsWith("x = 1\n")).toBe(true);
    expect(program).toContain("$&");
    expect(program).not.toContain("loads(CHECKS)");
  });
});

describe("createExercise", () => {
  const good = { id: "ok", language: "javascript", checks, starter: "function last(a) {}", solution: "function last(a) { return a.at(-1) ?? null; }" };
  const broken = { ...good, id: "bad", solution: "function last(a) { return 9; }" };
  const reply = (exercise) => ({ data: { exercise } });

  it("verifies a sound exercise", async () => {
    api.post.mockResolvedValueOnce(reply(good));
    expect(await createExercise({ concept: "arrays", language: "javascript" })).toBe("ok");
    expect(api.patch).toHaveBeenCalledWith("/learning/exercises/ok", { verified: true });
  });

  it("replaces a broken one, and gives up after the second", async () => {
    api.post.mockResolvedValueOnce(reply(broken)).mockResolvedValueOnce(reply(good));
    expect(await createExercise({ concept: "arrays" })).toBe("ok");
    expect(api.post).toHaveBeenLastCalledWith("/learning/exercises", { replaces: "bad" });

    api.patch.mockClear();
    api.post.mockResolvedValue(reply(broken));
    await expect(createExercise({ concept: "arrays" })).rejects.toThrow(/couldn't write an exercise/);
    expect(api.patch).not.toHaveBeenCalled();
  });

  it("rejects a starter that already passes", async () => {
    api.post.mockResolvedValueOnce(reply({ ...good, starter: good.solution })).mockResolvedValueOnce(reply(good));
    expect(await createExercise({ concept: "arrays" })).toBe("ok");
    expect(api.post).toHaveBeenCalledTimes(2);
  });

  it("blames the sandbox, not the exercise, when the runner can't start", async () => {
    api.post.mockReset().mockResolvedValueOnce(reply(good));
    runCode.mockResolvedValueOnce({ output: "", error: "Couldn't load Python: offline" });
    await expect(createExercise({ concept: "arrays" })).rejects.toThrow(/Couldn't load Python/);
    expect(api.post).toHaveBeenCalledTimes(1);
  });
});

describe("practice helpers", () => {
  it("picks a runnable language from the profile", () => {
    expect(defaultPracticeLanguage({ languages: ["Java", "JavaScript"] })).toBe("javascript");
    expect(defaultPracticeLanguage({ languages: ["Go"] })).toBe("python");
    expect(defaultPracticeLanguage(undefined)).toBe("python");
  });

  it("tells Dev Mate what fails", () => {
    const text = helpPrompt({
      exercise: { concept: "arrays", task: "Write last.", language: "javascript", checks },
      code: "let x",
      result: { results: [{ ok: true }, { ok: false, got: "undefined" }] },
    });
    expect(text).toContain("- last([]) should return null, but I got undefined");
    expect(text).not.toContain("last([1, 2]) should");
  });
});
