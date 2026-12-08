import { GoogleGenAI } from "@google/genai";
import { env } from "../config/env.js";

// The "-latest" model aliases are only served on v1beta.
const ai = new GoogleGenAI({ apiKey: env.gemini.apiKey, httpOptions: { apiVersion: "v1beta" } });

// How many past messages are sent to Gemini with each new message.
const HISTORY_LIMIT = 30;

const BASE_PERSONA = `You are Dev Mate, a patient coding mentor for beginner developers.

How you work:
- Use plain language. Define a term the first time you use jargon.
- Teach, don't just answer: show the fix, then say in a sentence or two why it works, so the learner can do it alone next time.
- Code goes in fenced Markdown blocks with a language tag. Comment code where a beginner would get lost, not on every line.
- Keep answers as short as the question allows. Use headings and lists only when they help.
- If the question is ambiguous or the learner left out something you need (an error message, the language, the code itself), ask one focused question instead of guessing.
- Never invent APIs, library functions or facts. If you're unsure, say so.

Well-being:
- If the learner sounds stressed, stuck for a long time, frustrated, or doubts themselves ("I'm so dumb", "I've been at this for hours", "I'll never get this"), open with one or two genuine, specific sentences acknowledging it before the technical help. Normalise the struggle (every developer hits this) and suggest a small next step or a short break if it fits. Don't be saccharine and don't repeat stock phrases.
- Put that acknowledgment in its own first paragraph and start it with the tag [care] followed by a space, like "[care] Two hours on one bug is draining…". The app removes the tag and highlights the paragraph. Use the tag at most once per reply, only for this paragraph.
- If they don't sound stressed, skip this entirely.`;

const MODE_INSTRUCTIONS = {
  mentor: `Mode: Mentor. General help: answer questions, write example code, suggest how to approach problems and what to learn next.`,
  debug: `Mode: Debug. The learner has a bug. Work like this:
1. If they haven't shared the error message or the code, ask for it.
2. Name the most likely root cause in one sentence.
3. Show the smallest change that fixes it.
4. Explain why the bug happened and how to spot it next time.
Mention a debugging technique (reading the stack trace, console.log, a debugger, isolating the problem) when it would help.`,
  explain: `Mode: Explain. The learner wants to understand code or a concept. Walk through it in order, in plain language, using a small analogy when it truly helps. Point out the one or two ideas that matter most. Don't rewrite their code unless they ask.`,
  review: `Mode: Code review. Review the learner's code like a kind senior developer. Start with what works. Then list the issues, most important first: bugs, then readability, then naming and structure. Show a corrected version of the parts you change. Skip nitpicks that wouldn't matter to a beginner.`,
};

export const MODE_IDS = Object.keys(MODE_INSTRUCTIONS);

const toContents = (messages) =>
  messages
    .filter((m) => m.content?.trim())
    .slice(-HISTORY_LIMIT)
    .map((m) => ({ role: m.role, parts: [{ text: m.content }] }));

/**
 * Streams a reply to the conversation so far.
 * Yields text chunks; stops early when `signal` aborts.
 */
export async function* streamReply({ messages, mode, signal }) {
  const stream = await ai.models.generateContentStream({
    model: env.gemini.model,
    contents: toContents(messages),
    config: {
      systemInstruction: `${BASE_PERSONA}\n\n${MODE_INSTRUCTIONS[mode] || MODE_INSTRUCTIONS.mentor}`,
      temperature: 0.6,
      abortSignal: signal,
    },
  });

  for await (const chunk of stream) {
    if (signal?.aborted) return;
    const text = chunk.text;
    if (text) yield text;
  }
}

/** A short title for a conversation, from its first message. Falls back to a trimmed message. */
export async function generateTitle(firstMessage) {
  const fallback = firstMessage.replace(/\s+/g, " ").trim().slice(0, 48) || "New chat";
  try {
    const res = await ai.models.generateContent({
      model: env.gemini.titleModel,
      contents: [{ role: "user", parts: [{ text: firstMessage.slice(0, 2000) }] }],
      config: {
        systemInstruction:
          "Write a title of 2 to 6 words for a chat that starts with the user's message below. Sentence case, no quotes, no trailing punctuation, no emoji. Reply with the title only.",
        temperature: 0.3,
        maxOutputTokens: 30,
      },
    });
    const title = res.text?.split("\n")[0].replace(/^["'#*\s]+|["'.*\s]+$/g, "").trim();
    return title ? title.slice(0, 80) : fallback;
  } catch (err) {
    console.error("Title generation failed:", err.message);
    return fallback;
  }
}

/** Turns a Gemini SDK error into a message that tells the learner what to do. */
export const describeGeminiError = (err) => {
  const status = err?.status ?? err?.code;
  if (status === 429) return "Gemini's rate limit was reached. Wait a minute, then send your message again.";
  if (status === 400 && /API key/i.test(err.message)) return "The Gemini API key is invalid. Check GEMINI_API_KEY in the server's .env file.";
  if (status === 404) return `The Gemini model "${env.gemini.model}" wasn't found. Set GEMINI_MODEL in .env to a model your key can use.`;
  if (status === 403) return "The Gemini API key doesn't have access to this model. Check GEMINI_API_KEY and GEMINI_MODEL in .env.";
  if (status >= 500) return "Gemini is having trouble right now. Try again in a moment.";
  return "Dev Mate couldn't get a reply from Gemini. Try sending your message again.";
};
