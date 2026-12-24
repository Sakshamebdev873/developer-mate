import { beforeEach, describe, expect, it, vi } from "vitest";

const sdk = vi.hoisted(() => ({ generateContent: vi.fn(), generateContentStream: vi.fn() }));
vi.mock("@google/genai", () => ({
  GoogleGenAI: class {
    models = sdk;
  },
}));

const { generateRecap, generateTitle, streamReply } = await import("../../services/gemini.js");

beforeEach(() => vi.clearAllMocks());

const chunk = (text, finishReason) => ({ text, candidates: [{ finishReason }] });
const read = async (chunks) => {
  sdk.generateContentStream.mockResolvedValueOnce(chunks);
  const info = {};
  let text = "";
  for await (const t of streamReply({ messages: [{ role: "user", content: "hi" }], mode: "mentor", helpLevel: "show", info })) text += t;
  return { text, info };
};

describe("Gemini calls", () => {
  it("reports a reply that was cut off before its end", async () => {
    expect(await read([chunk("Half a"), chunk(" reply", "MAX_TOKENS")])).toEqual({ text: "Half a reply", info: { truncated: true } });
    expect((await read([chunk("All of it", "STOP")])).info.truncated).toBeUndefined();
  });

  it("puts a time limit on titles and structured output", async () => {
    sdk.generateContent.mockResolvedValueOnce({ text: "Loop trouble" });
    expect(await generateTitle("Why does my loop never end?")).toBe("Loop trouble");
    sdk.generateContent.mockResolvedValueOnce({ text: JSON.stringify({ learned: "Loops.", concepts: [] }) });
    await generateRecap({ messages: [{ role: "user", content: "hi" }] });
    for (const [args] of sdk.generateContent.mock.calls) expect(args.config.abortSignal).toBeInstanceOf(AbortSignal);
  });
});
