// Runs JavaScript and Python from code blocks in a sandboxed iframe (public/runner.html).
// One hidden iframe is shared; runs go one at a time. A run that goes over its time limit
// gets the whole iframe removed, which is the only sure way to stop a busy loop.

export const RUNNABLE = { javascript: "javascript", js: "javascript", mjs: "javascript", python: "python", py: "python", python3: "python" };
export const runnableLanguage = (lang) => RUNNABLE[lang?.toLowerCase()] ?? null;

const TIME_LIMIT = { javascript: 5000, python: 15000 }; // after the code starts
const LOAD_LIMIT = 90_000; // Python's first download can be slow
const MAX_OUTPUT = 20_000;

let frame = null;
let frameReady = null;
let queue = Promise.resolve();
const jobs = new Map();

function onMessage(e) {
  if (!frame || e.source !== frame.contentWindow) return;
  jobs.get(e.data?.id)?.(e.data);
}

function ensureFrame() {
  if (frame) return frameReady;
  frame = document.createElement("iframe");
  frame.setAttribute("sandbox", "allow-scripts");
  frame.setAttribute("aria-hidden", "true");
  frame.tabIndex = -1;
  frame.title = "Code runner";
  frame.src = "/runner.html";
  frame.style.display = "none";
  frameReady = new Promise((resolve) => frame.addEventListener("load", resolve, { once: true }));
  window.addEventListener("message", onMessage);
  document.body.appendChild(frame);
  return frameReady;
}

function killFrame() {
  frame?.remove();
  frame = null;
  frameReady = null;
  window.removeEventListener("message", onMessage);
}

/** True when the sandbox itself couldn't start, as opposed to the learner's code failing. */
export const isRunnerFailure = (error) =>
  /^(The code runner didn't start|Couldn't load Python|Your browser blocked the code runner)/.test(error ?? "");

/**
 * Runs code and reports as it goes. `onUpdate({ status, output })` is called with the latest state.
 * Resolves to { output, error, timedOut }.
 */
export function runCode({ language, code, onUpdate = () => {} }) {
  const lang = runnableLanguage(language);
  if (!lang) return Promise.resolve({ output: "", error: `Running ${language} isn't supported.` });

  const job = () =>
    new Promise((resolve) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2)}`;
      let output = "";
      let timer = null;

      const finish = (result) => {
        clearTimeout(timer);
        jobs.delete(id);
        resolve({ output, ...result });
      };
      const limit = (ms, message) => {
        clearTimeout(timer);
        timer = setTimeout(() => {
          killFrame();
          finish({ error: message, timedOut: true });
        }, ms);
      };

      jobs.set(id, (msg) => {
        if (msg.type === "status") onUpdate({ status: msg.text, output });
        else if (msg.type === "started") {
          onUpdate({ status: "Running…", output });
          limit(
            TIME_LIMIT[lang],
            `Stopped after ${TIME_LIMIT[lang] / 1000} seconds. Is there a loop that never ends, or a setInterval?`
          );
        } else if (msg.type === "stdout" || msg.type === "stderr") {
          if (output.length < MAX_OUTPUT) {
            output += msg.text;
            if (output.length >= MAX_OUTPUT) output = `${output.slice(0, MAX_OUTPUT)}\n… output cut off here.`;
          }
          onUpdate({ status: "Running…", output });
        } else if (msg.type === "done") {
          finish({ error: msg.error || null });
        }
      });

      limit(lang === "python" ? LOAD_LIMIT : 10_000, "The code runner didn't start. Check your connection and try again.");
      ensureFrame().then(() => frame?.contentWindow?.postMessage({ id, language: lang, code }, "*"));
    });

  const run = queue.then(job, job);
  queue = run.catch(() => {});
  return run;
}

// Python Tutor (pythontutor.com) steps through code and draws variables and memory.
// URL format from https://pythontutor.com/for-ai-assistants.html.
const TUTOR_LANG = { python: "311", py: "311", javascript: "js", js: "js", java: "java25", c: "c", cpp: "cpp", "c++": "cpp" };
export const TUTOR_MAX_CODE = 2000;

/** A link that opens the code in Python Tutor's visualiser, or null when it can't be shown there. */
export function visualizeUrl(language, code) {
  const py = TUTOR_LANG[language?.toLowerCase()];
  if (!py || !code.trim() || code.length > TUTOR_MAX_CODE) return null;
  return `https://pythontutor.com/visualize.html?via=ai#code=${encodeURIComponent(code)}&mode=display&py=${py}`;
}
