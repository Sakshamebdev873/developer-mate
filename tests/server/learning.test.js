import { beforeEach, describe, expect, it, vi } from "vitest";
import { chat, fake, geminiMock, parseSSE, signUp } from "./helpers.js";

vi.mock("../../services/gemini.js", () => geminiMock());

const { createApp } = await import("../../app.js");
const gemini = await import("../../services/gemini.js");
const { default: Conversation } = await import("../../models/Conversation.js");
const { default: Exercise } = await import("../../models/Exercise.js");
const { default: User } = await import("../../models/User.js");
const { cleanConcept, summariseConcepts } = await import("../../services/learning.js");
const app = createApp();

beforeEach(() => {
  fake.reset();
  vi.clearAllMocks();
});

const API = "/api/v1/learning";
const startChat = async (agent, message = "Why is it off by one?") =>
  parseSSE((await chat(agent, { message })).body)[0].data.conversation.id;
const recap = (agent, conversationId) => agent.post(`${API}/recap`).send({ conversationId });

/** Saves chats directly, so a test isn't limited by the daily quota. */
const seedChats = (userId, conceptLists) =>
  Conversation.create(
    conceptLists.map((concepts, i) => ({
      user: userId,
      title: `Chat ${i + 1}`,
      messages: [{ role: "user", content: "hi" }],
      recap: { learned: "Something.", concepts, createdAt: new Date() },
    }))
  );

describe("concept summary", () => {
  it("cleans names", () => {
    expect(cleanConcept('  "List\n indexing". ')).toBe("List indexing");
    expect(cleanConcept("x".repeat(90))).toHaveLength(40);
    expect(cleanConcept(null)).toBe("");
  });

  it("merges by name, counts each chat once and puts recurring concepts first", () => {
    const at = new Date("2026-12-01");
    const quiz = (picked) => ({ quiz: { concept: "List Indexing", picked, answer: 1 } });
    const result = summariseConcepts(
      [
        { _id: 1, title: "A", updatedAt: at, recap: { concepts: ["list indexing", "slicing"], createdAt: at }, messages: [quiz(1), quiz(0), quiz(undefined)] },
        { _id: 2, title: "B", updatedAt: at, recap: { concepts: ["List indexing"], createdAt: at } },
      ],
      [
        { concept: "slicing", createdAt: at, solvedAt: at },
        { concept: "slicing", createdAt: at, solvedAt: new Date("2026-12-03"), revealedAt: new Date("2026-12-02") },
      ]
    );
    expect(result.map((c) => c.name)).toEqual(["list indexing", "slicing"]);
    expect(result[0]).toMatchObject({ recurring: true, quizRight: 1, quizWrong: 1 });
    expect(result[0].chats).toHaveLength(2);
    // Solving after looking at the solution doesn't count as solved.
    expect(result[1]).toMatchObject({ recurring: false, solved: 1 });
  });
});

describe("recaps", () => {
  it("writes a recap once, then again only after a newer reply", async () => {
    const { agent } = await signUp(app);
    const id = await startChat(agent);
    const first = await recap(agent, id);
    expect(first.status).toBe(200);
    expect(first.body.recap).toMatchObject({ learned: "Lists start at `0`.", concepts: ["list indexing"], language: "python" });
    expect(first.body.remaining).toBe(3);

    await recap(agent, id);
    expect(gemini.generateRecap).toHaveBeenCalledTimes(1);
    expect((await agent.get(`/api/v1/conversations/${id}`)).body.conversation.recap.learned).toMatch(/Lists/);

    await chat(agent, { conversationId: id, message: "And slices?" });
    await recap(agent, id);
    expect(gemini.generateRecap).toHaveBeenCalledTimes(2);
    expect(gemini.generateRecap.mock.calls[1][0].known).toEqual(["list indexing"]);
  });

  it("refuses other people's chats, chats with no reply, and unconfirmed ages", async () => {
    const a = await signUp(app);
    const b = await signUp(app);
    const id = await startChat(a.agent);
    expect((await recap(b.agent, id)).status).toBe(404);

    fake.error = new Error("boom");
    const failed = await startChat(a.agent, "hi");
    fake.error = null;
    expect((await recap(a.agent, failed)).status).toBe(400);

    await User.updateOne({ email: a.email }, { $unset: { ageConfirmedAt: 1 } });
    expect((await recap(a.agent, id)).status).toBe(403);
    expect(gemini.generateRecap).not.toHaveBeenCalled();
  });

  it("answers 502 with a clear message when Gemini fails", async () => {
    const { agent } = await signUp(app);
    const id = await startChat(agent);
    fake.error = new Error("bad json");
    const res = await recap(agent, id);
    expect(res.status).toBe(502);
    expect(res.body.msg).toMatch(/couldn't write a recap/);
  });
});

describe("GET /learning", () => {
  it("shows only the learner's own concepts, and forgets a deleted chat", async () => {
    const a = await signUp(app);
    const b = await signUp(app);
    const [first] = await seedChats(a.user.id, [["loops"], ["loops", "scope"]]);

    let { body } = await a.agent.get(API);
    expect(body.concepts.map((c) => [c.name, c.chats.length, c.recurring])).toEqual([["loops", 2, true], ["scope", 1, false]]);
    expect(body.recaps).toHaveLength(2);
    expect((await b.agent.get(API)).body).toEqual({ concepts: [], recaps: [], exercises: [] });

    await a.agent.delete(`/api/v1/conversations/${first._id}`);
    ({ body } = await a.agent.get(API));
    expect(body.concepts.find((c) => c.name === "loops").recurring).toBe(false);
  });

  it("counts quiz answers by concept", async () => {
    const { agent } = await signUp(app);
    const res = parseSSE((await chat(agent, { message: "What is len?", mode: "explain" })).body);
    const conversationId = res[0].data.conversation.id;
    const messageId = res.at(-1).data.message.id;
    await agent.post("/api/v1/chat/quiz").send({ conversationId, messageId });
    expect((await agent.get(API)).body.concepts).toEqual([]); // not until it's answered
    await agent.patch(`/api/v1/conversations/${conversationId}/messages/${messageId}/quiz`).send({ picked: 0 });
    expect((await agent.get(API)).body.concepts).toMatchObject([{ name: "list length", quizRight: 0, quizWrong: 1 }]);
  });

  it("tells the tutor about concepts that recur in other chats", async () => {
    const { agent, user } = await signUp(app);
    const [first] = await seedChats(user.id, [["loops"], ["loops", "scope"]]);
    await chat(agent, { message: "hi" });
    expect(fake.calls.at(-1).recurring).toEqual(["loops"]);
    // The chat itself doesn't count as "before".
    await chat(agent, { conversationId: String(first._id), message: "hi" });
    expect(fake.calls.at(-1).recurring).toEqual([]);
  });
});

describe("exercises", () => {
  const create = (agent, body) => agent.post(`${API}/exercises`).send(body);

  it("lists an exercise once verified, and hides the solution until it's solved", async () => {
    const { agent } = await signUp(app);
    const created = await create(agent, { concept: "list indexing", language: "python" });
    expect(created.status).toBe(201);
    const { id, solution } = created.body.exercise;
    expect(solution).toMatch(/items\[-1\]/); // the browser needs it to verify
    expect((await agent.get(API)).body.exercises).toEqual([]);

    const url = `${API}/exercises/${id}`;
    await agent.patch(url).send({ verified: true });
    expect((await agent.get(url)).body.exercise.solution).toBeUndefined();

    let { body } = await agent.patch(url).send({ code: "nope", passed: false });
    expect(body.exercise).toMatchObject({ attempts: 1, solved: false, code: "nope" });
    ({ body } = await agent.patch(url).send({ code: "yes", passed: true }));
    expect(body.exercise).toMatchObject({ attempts: 2, solved: true });
    expect(body.exercise.solution).toBeTruthy();

    ({ body } = await agent.get(API));
    expect(body.exercises).toMatchObject([{ id, solved: true, solvedAlone: true }]);
    expect(body.concepts).toMatchObject([{ name: "list indexing", solved: 1 }]);
  });

  it("replaces a broken exercise once without using up a message", async () => {
    const { agent } = await signUp(app);
    const first = await create(agent, { concept: "loops" });
    expect(first.body.remaining).toBe(4);
    const second = await create(agent, { replaces: first.body.exercise.id });
    expect(second.body.exercise.concept).toBe("loops");
    expect((await agent.get("/api/v1/chat/usage")).body.remaining).toBe(4);
    expect((await create(agent, { replaces: second.body.exercise.id })).status).toBe(400);
    expect((await create(agent, { replaces: "junk" })).status).toBe(400);
    expect(await Exercise.countDocuments()).toBe(1);
  });

  it("can't swap a verified exercise for a free one", async () => {
    const { agent } = await signUp(app);
    const { id } = (await create(agent, { concept: "loops" })).body.exercise;
    await agent.patch(`${API}/exercises/${id}`).send({ verified: true });
    expect((await create(agent, { replaces: id })).status).toBe(400);
    expect(await Exercise.countDocuments()).toBe(1);
  });

  it("validates input and explains when a concept doesn't fit", async () => {
    const { agent } = await signUp(app);
    expect((await create(agent, {})).status).toBe(400);
    expect((await create(agent, { concept: "loops", language: "java" })).status).toBe(400);
    fake.exercise = null;
    const res = await create(agent, { concept: "css grid" });
    expect(res.status).toBe(422);
    expect(res.body.msg).toMatch(/css grid/);
  });

  it("keeps exercises private, exports them, and deletes them with the account", async () => {
    const a = await signUp(app);
    const b = await signUp(app);
    const { id } = (await create(a.agent, { concept: "loops" })).body.exercise;
    const url = `${API}/exercises/${id}`;
    await a.agent.patch(url).send({ verified: true });
    expect((await b.agent.get(url)).status).toBe(404);
    expect((await b.agent.patch(url).send({ passed: true })).status).toBe(404);
    expect((await b.agent.delete(url)).status).toBe(404);
    expect((await a.agent.get(`${API}/exercises/junk`)).status).toBe(404);
    expect((await a.agent.get("/api/v1/auth/export")).body.exercises).toHaveLength(1);

    await a.agent.delete("/api/v1/auth/me").send({ password: "password123" });
    expect(await Exercise.countDocuments()).toBe(0);
  });
});
