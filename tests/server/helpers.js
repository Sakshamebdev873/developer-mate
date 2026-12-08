import request from "supertest";
import { vi } from "vitest";

/**
 * A stand-in for services/gemini.js. Tests set `fake.replies` to the chunks each streamReply call
 * yields (one array per call), or `fake.error` to make it throw.
 */
export const fake = {
  replies: [],
  calls: [],
  error: null,
  reset() {
    this.replies = [];
    this.calls = [];
    this.error = null;
  },
};

export const geminiMock = () => ({
  streamReply: vi.fn(async function* (args) {
    fake.calls.push(args);
    if (fake.error) throw fake.error;
    const chunks = fake.replies.shift() ?? ["Hello ", "there."];
    args.info.model = "gemini-test-001";
    args.info.usage = { input: 10, output: 5, thoughts: 2, cached: 0 };
    for (const c of chunks) {
      if (args.signal?.aborted) return;
      yield c;
    }
  }),
  generateTitle: vi.fn(async (m) => `Title: ${m.slice(0, 10)}`),
  generateQuiz: vi.fn(async () => ({
    question: "What does `len([1,2])` return?",
    choices: ["1", "2", "3"],
    answer: 1,
    explanation: "Two items.",
    usage: { input: 3, output: 3, thoughts: 0, cached: 0 },
  })),
  describeGeminiError: (err) => (err?.blocked ? "blocked" : err?.timedOut ? "timeout" : "gemini failed"),
});

let counter = 0;
/** Signs up a fresh adult account and returns a supertest agent that carries its cookie. */
export async function signUp(app, extra = {}) {
  const agent = request.agent(app);
  const email = `learner${++counter}@example.com`;
  const res = await agent
    .post("/api/v1/auth/register")
    .send({ name: "Ada", email, password: "password123", adult: true, ...extra });
  return { agent, email, user: res.body.user, res };
}

/** Parses an SSE body into [{ event, data }]. */
export function parseSSE(text) {
  return text
    .split("\n\n")
    .map((block) => {
      let event = "message";
      let data = "";
      for (const line of block.split("\n")) {
        if (line.startsWith("event:")) event = line.slice(6).trim();
        else if (line.startsWith("data:")) data += line.slice(5).trim();
      }
      return data ? { event, data: JSON.parse(data) } : null;
    })
    .filter(Boolean);
}

export const chat = (agent, body) =>
  agent
    .post("/api/v1/chat")
    .send(body)
    .buffer(true)
    .parse((res, cb) => {
      let text = "";
      res.setEncoding("utf8");
      res.on("data", (c) => (text += c));
      res.on("end", () => cb(null, text));
    });
