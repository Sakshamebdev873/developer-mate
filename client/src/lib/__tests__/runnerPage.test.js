import { readFileSync } from "node:fs";
import { Worker } from "node:worker_threads";
import { describe, expect, it } from "vitest";

// Runs the JavaScript worker from public/runner.html in a Node worker with the browser globals it uses.
const html = readFileSync(new URL("../../../public/runner.html", import.meta.url), "utf8");
const source = new Function(`return ${/const JS_WORKER = (`[\s\S]*?`);/.exec(html)[1]}`)();
const SHIM = `
  const { parentPort } = require("node:worker_threads");
  globalThis.self = globalThis;
  self.postMessage = (m) => parentPort.postMessage(m);
  self.addEventListener = (_type, fn) => process.on("unhandledRejection", (reason) => fn({ reason, preventDefault() {} }));
  parentPort.on("message", (data) => self.onmessage({ data }));
`;

const run = (code) =>
  new Promise((resolve, reject) => {
    const worker = new Worker(`${SHIM}{${source}}`, { eval: true });
    let output = "";
    worker.on("error", reject);
    worker.on("message", (m) => {
      if (m.type === "stdout" || m.type === "stderr") output += m.text;
      if (m.type !== "done") return;
      worker.terminate();
      resolve({ output, error: m.error ?? null });
    });
    worker.postMessage(code);
  });

describe("JavaScript runner", () => {
  it("keeps output printed after several awaits", async () => {
    const res = await run("const f = async () => { for (let i = 0; i < 5; i++) { await null; console.log(i); } }; f();");
    expect(res).toEqual({ output: "0\n1\n2\n3\n4\n", error: null });
  });

  it("waits for timers started inside async code", async () => {
    const res = await run("const f = async () => { await null; await new Promise((r) => setTimeout(r, 20)); console.log('late'); }; f();");
    expect(res.output).toBe("late\n");
  });

  it("reports an async function that fails", async () => {
    expect((await run("async function main() { await null; null.x; } main();")).error).toMatch(/^TypeError/);
    expect((await run("throw new Error('no')")).error).toBe("Error: no");
  });

  it("prints values as a console does", async () => {
    const print = async (code) => (await run(`console.log(${code})`)).output.trimEnd();
    expect(await print(`["1","2","3"].map(parseInt)`)).toBe("[1, NaN, NaN]");
    expect(await print(`{ a: undefined, "b-c": "x" }, "hi"`)).toBe('{ a: undefined, "b-c": "x" } hi');
    expect(await print(`(() => { const a = { n: 1 }; return [a, a]; })()`)).toBe("[{ n: 1 }, { n: 1 }]");
    expect(await print(`(() => { const a = {}; a.me = a; return a; })()`)).toBe("{ me: [Circular] }");
    expect(await print(`new Map([["k", 1]]), new Set([1, 2]), [], {}`)).toBe('Map(1) { "k" => 1 } Set(2) { 1, 2 } [] {}');
  });

  it("supports the other console methods", async () => {
    const res = await run("console.group('g'); console.count(); console.count(); console.assert(1 === 2, 'math'); console.groupEnd();");
    expect(res).toEqual({ output: "g\ndefault: 1\ndefault: 2\nAssertion failed math\n", error: null });
  });
});
