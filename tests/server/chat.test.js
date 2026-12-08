import { beforeEach, describe, expect, it, vi } from "vitest";
import { chat, fake, geminiMock, parseSSE, signUp } from "./helpers.js";

vi.mock("../../services/gemini.js", () => geminiMock());

const { createApp } = await import("../../app.js");
const { default: Conversation } = await import("../../models/Conversation.js");
const { default: User } = await import("../../models/User.js");
const { default: Usage } = await import("../../models/Usage.js");
const app = createApp();

beforeEach(() => fake.reset());

const events = (res) => parseSSE(res.body);
const names = (res) => events(res).map((e) => e.event);
const done = (res) => events(res).find((e) => e.event === "done").data;

describe("POST /chat", () => {
  it("streams a reply in order and saves both messages", async () => {
    const { agent } = await signUp(app);
    const res = await chat(agent, { message: "Why is my loop infinite?", mode: "debug" });
    expect(res.status).toBe(200);
    expect(names(res)).toEqual(["meta", "delta", "delta", "title", "done"]);

    const { message, remaining } = done(res);
    expect(message.content).toBe("Hello there.");
    expect(remaining).toBe(4);

    const saved = await Conversation.findOne();
    expect(saved.messages.map((m) => m.role)).toEqual(["user", "model"]);
    expect(saved.messages[1]).toMatchObject({ model: "gemini-test-001", helpLevel: "show" });
    expect(saved.messages[1].usage.output).toBe(5);
    expect(saved.replyingSince).toBeUndefined();
    expect(saved.title).toMatch(/^Title:/);
  });

  it("validates before opening the stream", async () => {
    const { agent } = await signUp(app);
    expect((await chat(agent, { message: "" })).status).toBe(400);
    expect((await chat(agent, { message: "x".repeat(12001) })).status).toBe(400);
    expect((await chat(agent, { message: "hi", mode: "nope" })).status).toBe(400);
    expect((await chat(agent, { message: "hi", helpLevel: "everything" })).status).toBe(400);
    expect(fake.calls).toHaveLength(0);
  });

  it("refuses accounts that haven't confirmed they're 18+", async () => {
    const { agent, email } = await signUp(app);
    await User.updateOne({ email }, { $unset: { ageConfirmedAt: 1 } });
    expect((await chat(agent, { message: "hi" })).status).toBe(403);
  });

  it("only lets the owner use a conversation", async () => {
    const a = await signUp(app);
    const b = await signUp(app);
    const first = await chat(a.agent, { message: "hi" });
    const id = events(first)[0].data.conversation.id;
    expect((await chat(b.agent, { conversationId: id, message: "mine now" })).status).toBe(404);
    expect((await b.agent.get(`/api/v1/conversations/${id}`)).status).toBe(404);
  });

  it("regenerates the last reply, simpler when asked", async () => {
    const { agent } = await signUp(app);
    const first = await chat(agent, { message: "Explain closures" });
    const id = events(first)[0].data.conversation.id;
    fake.replies = [["A simpler answer."]];
    const res = await chat(agent, { conversationId: id, regenerate: true, depth: "simpler" });
    expect(done(res).message.content).toBe("A simpler answer.");
    expect(fake.calls.at(-1).depth).toBe("simpler");
    const saved = await Conversation.findById(id);
    expect(saved.messages.map((m) => m.content)).toEqual(["Explain closures", "A simpler answer."]);
  });

  it("edits a message, drops what came after it, and answers again", async () => {
    const { agent } = await signUp(app);
    const first = await chat(agent, { message: "Waht is a list" });
    const { conversation, userMessage } = events(first)[0].data;
    await chat(agent, { conversationId: conversation.id, message: "And a dict?" });

    fake.replies = [["A list is…"]];
    const res = await chat(agent, { conversationId: conversation.id, editMessageId: userMessage.id, message: "What is a list?" });
    expect(res.status).toBe(200);
    const saved = await Conversation.findById(conversation.id);
    expect(saved.messages.map((m) => m.content)).toEqual(["What is a list?", "A list is…"]);
    expect(saved.messages[0].edited).toBe(true);
  });

  it("refuses a second reply while one is streaming in the same chat", async () => {
    const { agent } = await signUp(app);
    const first = await chat(agent, { message: "hi" });
    const id = events(first)[0].data.conversation.id;
    await Conversation.updateOne({ _id: id }, { replyingSince: new Date() });
    const res = await chat(agent, { conversationId: id, message: "again" });
    expect(res.status).toBe(409);
    // A stale lock (server restarted mid-reply) doesn't block forever.
    await Conversation.updateOne({ _id: id }, { replyingSince: new Date(Date.now() - 10 * 60 * 1000) });
    expect((await chat(agent, { conversationId: id, message: "again" })).status).toBe(200);
  });

  it("sends an error event and keeps the user message when Gemini fails", async () => {
    const { agent } = await signUp(app);
    fake.error = Object.assign(new Error("boom"), { status: 500 });
    const res = await chat(agent, { message: "hi" });
    expect(names(res)).toEqual(["meta", "title", "error", "done"]);
    expect(done(res).message).toBeNull();
    const saved = await Conversation.findOne();
    expect(saved.messages.map((m) => m.role)).toEqual(["user"]);
    expect(saved.replyingSince).toBeUndefined();
  });

  it("reports an empty reply", async () => {
    const { agent } = await signUp(app);
    fake.replies = [[]];
    const res = await chat(agent, { message: "hi" });
    expect(events(res).find((e) => e.event === "error").data.msg).toMatch(/empty reply/);
  });

  it("at Hint level, rewrites a reply that dumps a long code block", async () => {
    const { agent } = await signUp(app);
    const longCode = "```python\n" + Array.from({ length: 10 }, (_, i) => `x${i} = ${i}`).join("\n") + "\n```";
    fake.replies = [["Here's the fix:\n", longCode], ["Look at line 3: what index does it use?"]];
    const res = await chat(agent, { message: "fix my code", helpLevel: "hint" });

    expect(names(res)).toContain("reset");
    expect(fake.calls).toHaveLength(2);
    expect(fake.calls[1].strict).toBe(true);
    const saved = await Conversation.findOne();
    expect(saved.messages[1]).toMatchObject({ content: "Look at line 3: what index does it use?", retried: true, helpLevel: "hint" });
    expect(saved.messages[1].leaked).toBeUndefined();
    expect(saved.messages[1].usage.input).toBe(20); // both attempts counted
  });

  it("at Show me level, long code is fine", async () => {
    const { agent } = await signUp(app);
    const longCode = "```js\n" + "a();\n".repeat(20) + "```";
    fake.replies = [[longCode]];
    const res = await chat(agent, { message: "fix my code", helpLevel: "show" });
    expect(names(res)).not.toContain("reset");
  });

  it("enforces the daily message quota", async () => {
    const { agent } = await signUp(app);
    for (let i = 0; i < 5; i++) expect((await chat(agent, { message: `m${i}` })).status).toBe(200);
    const res = await chat(agent, { message: "one more" });
    expect(res.status).toBe(429);
    const usage = await agent.get("/api/v1/chat/usage");
    expect(usage.body).toMatchObject({ used: 5, limit: 5, remaining: 0 });
    const total = await Usage.findOne({ user: null });
    expect(total.outputTokens).toBe(35); // (5 output + 2 thinking) × 5
  });

  it("starts new chats at the learner's default help level", async () => {
    const { agent } = await signUp(app);
    await agent.patch("/api/v1/auth/me").send({ profile: { defaultHelp: "nudge", level: "new" } });
    const res = await chat(agent, { message: "hi" });
    expect(events(res)[0].data.conversation.helpLevel).toBe("nudge");
    expect(fake.calls[0]).toMatchObject({ helpLevel: "nudge", profile: expect.objectContaining({ level: "new" }) });
  });
});

describe("quiz, feedback, delete and restore", () => {
  it("writes a quiz once, hides the answer until picked, and records the pick", async () => {
    const { agent } = await signUp(app);
    const first = await chat(agent, { message: "what is len?" });
    const id = events(first)[0].data.conversation.id;
    const replyId = done(first).message.id;

    const res = await agent.post("/api/v1/chat/quiz").send({ conversationId: id, messageId: replyId }).expect(200);
    expect(res.body.message.quiz).toMatchObject({ question: expect.any(String), picked: null });
    expect(res.body.message.quiz.answer).toBeUndefined();

    const again = await agent.post("/api/v1/chat/quiz").send({ conversationId: id, messageId: replyId }).expect(200);
    expect(again.body.message.quiz.question).toBe(res.body.message.quiz.question);

    const picked = await agent.patch(`/api/v1/conversations/${id}/messages/${replyId}/quiz`).send({ picked: 0 }).expect(200);
    expect(picked.body.message.quiz).toMatchObject({ picked: 0, answer: 1 });
  });

  it("stores thumbs up/down with a reason", async () => {
    const { agent } = await signUp(app);
    const first = await chat(agent, { message: "hi" });
    const id = events(first)[0].data.conversation.id;
    const replyId = done(first).message.id;
    const res = await agent
      .patch(`/api/v1/conversations/${id}/messages/${replyId}/feedback`)
      .send({ rating: "down", reason: "gave-away" })
      .expect(200);
    expect(res.body.message.feedback).toEqual({ rating: "down", reason: "gave-away" });
    await agent.patch(`/api/v1/conversations/${id}/messages/${replyId}/feedback`).send({ rating: "meh" }).expect(400);
  });

  it("soft-deletes a chat and restores it", async () => {
    const { agent } = await signUp(app);
    const first = await chat(agent, { message: "hi" });
    const id = events(first)[0].data.conversation.id;

    await agent.delete(`/api/v1/conversations/${id}`).expect(200);
    expect((await agent.get("/api/v1/conversations")).body.conversations).toHaveLength(0);
    await agent.get(`/api/v1/conversations/${id}`).expect(404);

    await agent.post(`/api/v1/conversations/${id}/restore`).expect(200);
    expect((await agent.get("/api/v1/conversations")).body.conversations).toHaveLength(1);
  });

  it("searches titles by substring and messages by word", async () => {
    const { agent } = await signUp(app);
    await chat(agent, { message: "my recursion question" });
    fake.replies = [["Use a dictionary comprehension here."]];
    await chat(agent, { message: "something else" });
    const byTitle = await agent.get("/api/v1/conversations").query({ q: "recursi" });
    expect(byTitle.body.conversations).toHaveLength(1);
    const byWord = await agent.get("/api/v1/conversations").query({ q: "comprehension" });
    expect(byWord.body.conversations).toHaveLength(1);
  });
});
