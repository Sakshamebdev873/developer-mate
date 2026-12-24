import { spawnSync } from "node:child_process";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import request from "supertest";
import { chat, fake, geminiMock, parseSSE, signUp } from "./helpers.js";

vi.mock("../../services/gemini.js", () => geminiMock());

const { createApp } = await import("../../app.js");
const gemini = await import("../../services/gemini.js");
const { default: Conversation } = await import("../../models/Conversation.js");
const { default: Usage } = await import("../../models/Usage.js");
const { default: User } = await import("../../models/User.js");
const { recordTokens, takeMessage } = await import("../../services/usage.js");
const app = createApp();

beforeEach(() => fake.reset());
afterEach(() => vi.restoreAllMocks());

const events = (res) => parseSSE(res.body);
const done = (res) => events(res).find((e) => e.event === "done").data;
const boom = () => Object.assign(new Error("boom"), { status: 500 });
const used = async (agent) => (await agent.get("/api/v1/chat/usage")).body.used;

/** Runs `fn` while the title of the next new chat is being written. */
const whileTitling = (fn) =>
  gemini.generateTitle.mockImplementationOnce(async () => {
    await fn();
    return "Written by Gemini";
  });

describe("replies", () => {
  it("keeps the old reply when regenerating fails", async () => {
    const { agent } = await signUp(app);
    const first = await chat(agent, { message: "Explain closures" });
    const id = events(first)[0].data.conversation.id;
    const before = done(first).message;

    fake.error = boom();
    const res = await chat(agent, { conversationId: id, regenerate: true });
    expect(events(res).map((e) => e.event)).toEqual(["meta", "error", "done"]);
    expect(done(res).message).toMatchObject({ id: before.id, content: before.content, createdAt: before.createdAt });

    const saved = await Conversation.findById(id);
    expect(saved.messages.map((m) => m.content)).toEqual(["Explain closures", "Hello there."]);
    expect(saved.replyingSince).toBeUndefined();
  });

  it("marks a reply that hit the length limit as unfinished", async () => {
    const { agent } = await signUp(app);
    fake.truncated = true;
    expect(done(await chat(agent, { message: "hi" })).message.stopped).toBe(true);
  });

  it("keeps a title the learner typed while the first reply was streaming", async () => {
    const { agent } = await signUp(app);
    whileTitling(async () => {
      await vi.waitFor(async () => expect(await Conversation.countDocuments()).toBe(1));
      await Conversation.updateOne({}, { title: "My own title" });
    });
    const res = await chat(agent, { message: "hi" });
    expect((await Conversation.findOne()).title).toBe("My own title");
    expect(events(res).some((e) => e.event === "title")).toBe(false);
  });

  it("saves the reply and frees the chat without waiting for the title", async () => {
    const { agent } = await signUp(app);
    let whileWaiting;
    whileTitling(() =>
      vi.waitFor(
        async () => {
          whileWaiting = await Conversation.findOne().lean();
          expect(whileWaiting?.messages).toHaveLength(2);
        },
        { timeout: 3000 }
      ).catch(() => {})
    );
    await chat(agent, { message: "hi" });
    expect(whileWaiting.messages).toHaveLength(2);
    expect(whileWaiting.replyingSince).toBeUndefined();
  });

  it("doesn't treat an object as a conversation id", async () => {
    const { agent } = await signUp(app);
    await chat(agent, { message: "hi" });
    expect((await chat(agent, { conversationId: { $ne: null }, message: "again" })).status).toBe(404);
    expect((await agent.post("/api/v1/learning/recap").send({ conversationId: { $ne: null } })).status).toBe(404);
  });
});

describe("daily quota", () => {
  it("counts messages sent at the same moment on a new day", async () => {
    const { user } = await signUp(app);
    const left = await Promise.all(Array.from({ length: 5 }, () => takeMessage(user.id)));
    expect(left.sort()).toEqual([0, 1, 2, 3, 4]);
    await expect(takeMessage(user.id)).rejects.toMatchObject({ statusCode: 429 });
  });

  it("gives the message back when Gemini fails, but not when it refuses", async () => {
    const { agent } = await signUp(app);
    fake.error = boom();
    expect(done(await chat(agent, { message: "hi" })).remaining).toBe(5);
    expect(await used(agent)).toBe(0);

    fake.error = Object.assign(new Error("no"), { blocked: true });
    expect(done(await chat(agent, { message: "hi" })).remaining).toBe(4);
  });

  it("gives the message back when a quiz, recap or exercise can't be written", async () => {
    const { agent } = await signUp(app);
    const res = await chat(agent, { message: "hi" });
    const conversationId = events(res)[0].data.conversation.id;
    gemini.generateQuiz.mockRejectedValueOnce(boom());
    gemini.generateRecap.mockRejectedValueOnce(boom());
    gemini.generateExercise.mockRejectedValueOnce(boom());
    const quiz = { conversationId, messageId: done(res).message.id };
    expect((await agent.post("/api/v1/chat/quiz").send(quiz)).status).toBe(502);
    expect((await agent.post("/api/v1/learning/recap").send({ conversationId })).status).toBe(502);
    expect((await agent.post("/api/v1/learning/exercises").send({ concept: "loops" })).status).toBe(502);
    expect(await used(agent)).toBe(1);
    // A quiz that works tells the client what's left.
    expect((await agent.post("/api/v1/chat/quiz").send(quiz)).body.remaining).toBe(3);
  });

  it("doesn't recreate usage for an account deleted mid-reply", async () => {
    const { agent, user } = await signUp(app);
    await agent.delete("/api/v1/auth/me").send({ password: "password123" }).expect(200);
    await recordTokens(user.id, { input: 1, output: 1 });
    expect(await Usage.countDocuments({ user: user.id })).toBe(0);
    expect(await Usage.countDocuments({ user: null })).toBe(1);
  });
});

describe("accounts", () => {
  it("doesn't log people out when the database has a hiccup", async () => {
    const { agent } = await signUp(app);
    vi.spyOn(console, "error").mockImplementation(() => {});
    const down = () => {
      throw new Error("db down");
    };
    const find = vi.spyOn(User, "findById").mockImplementation(down);
    const me = await agent.get("/api/v1/auth/me");
    const list = await agent.get("/api/v1/conversations");
    find.mockRestore();
    expect([me.status, list.status]).toEqual([500, 500]);
    expect(me.headers["set-cookie"]).toBeUndefined();
    expect((await agent.get("/api/v1/auth/me")).body.user).not.toBeNull();
  });

  it("answers 409 when the same email signs up twice at once", async () => {
    const body = { name: "Ada", email: "twice@example.com", password: "password123", adult: true };
    const both = await Promise.all([1, 2].map(() => request(app).post("/api/v1/auth/register").send(body)));
    expect(both.map((r) => r.status).sort()).toEqual([201, 409]);
  });

  it("refuses passwords longer than bcrypt can check, and shortens long names", async () => {
    const { agent, res } = await signUp(app, { name: "x".repeat(80) });
    expect(res.body.user.name).toHaveLength(60);
    expect((await signUp(app, { password: "p".repeat(73) })).res.status).toBe(400);
    const change = await agent.post("/api/v1/auth/password").send({ current: "password123", next: "é".repeat(40) });
    expect(change.status).toBe(400);
  });
});

describe("configuration", () => {
  const start = (JWT_SECRET) =>
    spawnSync(process.execPath, ["--input-type=module", "-e", 'await import("./config/env.js")'], {
      env: { ...process.env, NODE_ENV: "production", MONGO_URL: "x", GEMINI_API_KEY: "x", JWT_SECRET },
      encoding: "utf8",
    });

  it("won't run in production with the example JWT secret", () => {
    const res = start("change-me-to-a-long-random-string");
    expect(res.status).toBe(1);
    expect(res.stderr).toMatch(/JWT_SECRET/);
    expect(start("a-real-secret-that-is-long-enough-1234").status).toBe(0);
  });
});
