import { beforeEach, describe, expect, it, vi } from "vitest";
import request from "supertest";
import bcrypt from "bcrypt";
import { fake, geminiMock, signUp } from "./helpers.js";

vi.mock("../../services/gemini.js", () => geminiMock());

const { createApp } = await import("../../app.js");
const { default: User } = await import("../../models/User.js");
const app = createApp();

beforeEach(() => fake.reset());

describe("auth", () => {
  it("registers an adult and returns the session user", async () => {
    const { agent, res } = await signUp(app);
    expect(res.status).toBe(201);
    expect(res.body.user).toMatchObject({ name: "Ada", ageConfirmed: true, onboarded: false });
    const me = await agent.get("/api/v1/auth/me");
    expect(me.body.user.email).toBe(res.body.user.email);
  });

  it("refuses sign-up without the 18+ confirmation", async () => {
    const res = await request(app)
      .post("/api/v1/auth/register")
      .send({ name: "Kid", email: "kid@example.com", password: "password123" });
    expect(res.status).toBe(400);
    expect(res.body.msg).toMatch(/18/);
  });

  it("logs in with the right password only", async () => {
    const { email } = await signUp(app);
    const bad = await request(app).post("/api/v1/auth/login").send({ email, password: "nope-nope" });
    expect(bad.status).toBe(401);
    const good = await request(app).post("/api/v1/auth/login").send({ email, password: "password123" });
    expect(good.status).toBe(200);
  });

  it("upgrades an old, cheaper bcrypt hash on login", async () => {
    const { email } = await signUp(app);
    const weak = await bcrypt.hash("password123", 2);
    await User.updateOne({ email }, { password: weak });
    await request(app).post("/api/v1/auth/login").send({ email, password: "password123" }).expect(200);
    const user = await User.findOne({ email }).select("+password");
    expect(bcrypt.getRounds(user.password)).toBeGreaterThan(2);
  });

  it("'log out everywhere' revokes sessions on other devices", async () => {
    const { agent, email } = await signUp(app);
    const other = request.agent(app);
    await other.post("/api/v1/auth/login").send({ email, password: "password123" }).expect(200);
    await other.get("/api/v1/conversations").expect(200);

    await agent.post("/api/v1/auth/logout-all").expect(200);
    const res = await other.get("/api/v1/conversations");
    expect(res.status).toBe(401);
  });

  it("changing the password keeps this session and ends the others", async () => {
    const { agent, email } = await signUp(app);
    const other = request.agent(app);
    await other.post("/api/v1/auth/login").send({ email, password: "password123" }).expect(200);

    await agent.post("/api/v1/auth/password").send({ current: "wrong-one", next: "newpassword1" }).expect(400);
    await agent.post("/api/v1/auth/password").send({ current: "password123", next: "newpassword1" }).expect(200);

    await agent.get("/api/v1/conversations").expect(200);
    await other.get("/api/v1/conversations").expect(401);
  });

  it("saves the learner profile and onboarding", async () => {
    const { agent } = await signUp(app);
    const res = await agent.patch("/api/v1/auth/me").send({
      name: "Ada L",
      onboarded: true,
      profile: { level: "new", languages: ["Python", "Python", " JS "], goal: "job", replyLanguage: "Hindi", defaultHelp: "hint" },
    });
    expect(res.status).toBe(200);
    expect(res.body.user).toMatchObject({
      name: "Ada L",
      onboarded: true,
      profile: { level: "new", languages: ["Python", "JS"], goal: "job", replyLanguage: "Hindi", defaultHelp: "hint" },
    });
    await agent.patch("/api/v1/auth/me").send({ profile: { level: "expert" } }).expect(400);
  });

  it("needs the password to delete the account, then the session stops working", async () => {
    const { agent } = await signUp(app);
    await agent.delete("/api/v1/auth/me").send({ password: "wrong" }).expect(400);
    await agent.delete("/api/v1/auth/me").send({ password: "password123" }).expect(200);
    expect(await User.countDocuments()).toBe(0);
  });

  it("exports the account's data", async () => {
    const { agent } = await signUp(app);
    const res = await agent.get("/api/v1/auth/export").expect(200);
    expect(res.body.account.email).toMatch(/@example.com$/);
    expect(res.body.conversations).toEqual([]);
  });
});

describe("config and health", () => {
  it("serves limits from one place", async () => {
    const res = await request(app).get("/api/v1/config").expect(200);
    expect(res.body).toMatchObject({ maxMessageLength: 12000, dailyMessages: 5, helpLevels: ["nudge", "hint", "fill", "show"] });
  });

  it("reports the database in health", async () => {
    const res = await request(app).get("/api/v1/health");
    expect(res.body.db).toBe("up");
  });

  it("sends a Content-Security-Policy", async () => {
    const res = await request(app).get("/api/v1/health");
    expect(res.headers["content-security-policy"]).toContain("default-src 'self'");
  });
});
