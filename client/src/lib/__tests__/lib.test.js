import { describe, expect, it, vi } from "vitest";
import { onSessionEnded, parseEvent, streamChat } from "../api";
import { splitCare, stripCare } from "../care";
import { chatToMarkdown } from "../exportChat";
import { looksLikeError, nextHelp } from "../learning";
import { runnableLanguage, visualizeUrl } from "../runner";

describe("streamChat failures", () => {
  const reply = (text) => vi.stubGlobal("fetch", vi.fn(async () => new Response(text, { status: 200 })));

  it("says so when the server can't be reached or the connection drops", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => Promise.reject(new TypeError("Failed to fetch"))));
    await expect(streamChat({}, {})).rejects.toThrow(/Can't reach the Dev Mate server/);
    reply('event: delta\ndata: {"text":"Hal"}\n\n');
    await expect(streamChat({}, {})).rejects.toThrow(/connection dropped/);
  });

  it("still reports a stop as a stop", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => Promise.reject(new DOMException("stop", "AbortError"))));
    await expect(streamChat({}, {})).rejects.toMatchObject({ name: "AbortError" });
  });

  it("tells the app when the session has ended", async () => {
    const ended = vi.fn();
    onSessionEnded(ended);
    vi.stubGlobal("fetch", vi.fn(async () => Response.json({ msg: "Your session expired." }, { status: 401 })));
    await expect(streamChat({}, {})).rejects.toThrow(/expired/);
    expect(ended).toHaveBeenCalledOnce();
  });
});

describe("SSE parsing", () => {
  it("ignores heartbeat comments", () => {
    expect(parseEvent(": ping")).toBeNull();
  });

  it("reads events split across network chunks", async () => {
    const enc = new TextEncoder();
    const parts = ['event: meta\ndata: {"conversation":{"id":"c1"},"user', 'Message":{}}\n\n: ping\n\nevent: delta\nda', 'ta: {"text":"Hi"}\n\nevent: reset\ndata: {}\n\nevent: done\ndata: {"message":null}\n\n'];
    const body = new ReadableStream({
      start(c) {
        parts.forEach((p) => c.enqueue(enc.encode(p)));
        c.close();
      },
    });
    vi.stubGlobal("fetch", vi.fn(async () => new Response(body, { status: 200 })));
    const seen = [];
    await streamChat({}, {
      onMeta: (d) => seen.push(["meta", d.conversation.id]),
      onDelta: (d) => seen.push(["delta", d.text]),
      onReset: () => seen.push(["reset"]),
      onDone: (d) => seen.push(["done", d.message]),
    });
    expect(seen).toEqual([["meta", "c1"], ["delta", "Hi"], ["reset"], ["done", null]]);
    vi.unstubAllGlobals();
  });

  it("turns a 4xx into an Error with the server's message", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify({ msg: "Too many" }), { status: 429 })));
    await expect(streamChat({}, {})).rejects.toMatchObject({ message: "Too many", status: 429 });
    vi.unstubAllGlobals();
  });
});

describe("care line", () => {
  it("splits the tagged first paragraph", () => {
    expect(splitCare("[care] That's tough.\n\nHere's the fix.")).toEqual({ care: "That's tough.", body: "Here's the fix." });
  });
  it("hides a half-arrived tag while streaming", () => {
    expect(splitCare("[ca")).toEqual({ care: "", body: "" });
  });
  it("copies without the tag", () => {
    expect(stripCare("[care] Hang in there.\n\nFix it.")).toBe("Hang in there.\n\nFix it.");
  });
});

describe("learning helpers", () => {
  it("steps the help level up and stops at Show me", () => {
    expect(nextHelp("nudge").id).toBe("hint");
    expect(nextHelp("fill").id).toBe("show");
    expect(nextHelp("show")).toBeNull();
  });
  it("spots pasted errors", () => {
    expect(looksLikeError('Traceback (most recent call last):\n  File "a.py", line 1')).toBe(true);
    expect(looksLikeError("TypeError: x is not a function\n    at foo (app.js:3:5)")).toBe(true);
    expect(looksLikeError("How do I reverse a list?")).toBe(false);
  });
});

describe("runner helpers", () => {
  it("knows which languages run in the browser", () => {
    expect(runnableLanguage("py")).toBe("python");
    expect(runnableLanguage("JS")).toBe("javascript");
    expect(runnableLanguage("java")).toBeNull();
  });
  it("builds a Python Tutor link and refuses long code", () => {
    const url = visualizeUrl("python", "x = [1, 2]\nprint(x)");
    expect(url).toBe("https://pythontutor.com/visualize.html?via=ai#code=x%20%3D%20%5B1%2C%202%5D%0Aprint(x)&mode=display&py=311");
    expect(visualizeUrl("python", "x".repeat(2001))).toBeNull();
    expect(visualizeUrl("ruby", "puts 1")).toBeNull();
  });
});

describe("export", () => {
  it("writes the chat as Markdown without the care tag", () => {
    const md = chatToMarkdown({
      title: "Lists",
      messages: [
        { role: "user", content: "What's a list?" },
        { role: "model", content: "[care] No worries.\n\nA list holds items." },
      ],
    });
    expect(md).toBe("# Lists\n\n## You\n\nWhat's a list?\n\n## Dev Mate\n\nNo worries.\n\nA list holds items.\n");
  });
});
