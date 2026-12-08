import { GoogleGenAI } from "@google/genai";
import { env } from "../config/env.js";
import { buildSystemInstruction, toContents } from "./prompt.js";

const ai = new GoogleGenAI({ apiKey: env.gemini.apiKey, httpOptions: { apiVersion: "v1beta" } });

// Gemini's adjustable safety filters are off by default. Medium still lets through security
// lessons ("how does SQL injection work?") and everyday terms like "kill the process".
const SAFETY_SETTINGS = [
  "HARM_CATEGORY_HARASSMENT",
  "HARM_CATEGORY_HATE_SPEECH",
  "HARM_CATEGORY_SEXUALLY_EXPLICIT",
  "HARM_CATEGORY_DANGEROUS_CONTENT",
  "HARM_CATEGORY_JAILBREAK",
].map((category) => ({ category, threshold: "BLOCK_MEDIUM_AND_ABOVE" }));

// Finish reasons that mean Gemini stopped a reply for safety rather than finishing it.
const BLOCKED_FINISH = new Set(["SAFETY", "PROHIBITED_CONTENT", "BLOCKLIST", "SPII"]);

/** Thrown when Gemini refuses a message or stops a reply for safety. */
export class BlockedError extends Error {
  constructor(reason) {
    super(`Gemini blocked the request (${reason}).`);
    this.blocked = true;
    this.reason = reason;
  }
}

// Thinking is billed as output, so think hard only where it pays off. Gemini 3+ models take a
// thinking level; older ones (1.x, 2.x) reject it, so it's only sent to newer models.
const THINKING_BY_MODE = { mentor: "LOW", explain: "MEDIUM", debug: "HIGH", review: "HIGH" };
const supportsThinkingLevel = (model) => !/^gemini-(1|2)\./.test(model);
const thinkingFor = (model, level) => (supportsThinkingLevel(model) ? { thinkingConfig: { thinkingLevel: level } } : {});

const readUsage = (meta) =>
  meta && {
    input: meta.promptTokenCount ?? 0,
    output: meta.candidatesTokenCount ?? 0,
    thoughts: meta.thoughtsTokenCount ?? 0,
    cached: meta.cachedContentTokenCount ?? 0,
  };

/**
 * Streams a reply to the conversation so far.
 * Yields text chunks; stops early when `signal` aborts.
 * Fills `info.model` with the model version that answered and `info.usage` with token counts.
 * Throws a BlockedError if Gemini refuses the message or cuts the reply off for safety.
 */
export async function* streamReply({ messages, mode, helpLevel, profile, depth, strict, signal, info = {} }) {
  const model = env.gemini.model;
  const stream = await ai.models.generateContentStream({
    model,
    contents: toContents(messages),
    config: {
      systemInstruction: buildSystemInstruction({ mode, helpLevel, profile, messages, depth, strict }),
      temperature: 0.6,
      maxOutputTokens: env.gemini.maxOutputTokens,
      safetySettings: SAFETY_SETTINGS,
      ...thinkingFor(model, THINKING_BY_MODE[mode] ?? "MEDIUM"),
      abortSignal: signal,
    },
  });

  for await (const chunk of stream) {
    if (signal?.aborted) return;
    if (chunk.modelVersion) info.model = chunk.modelVersion;
    if (chunk.usageMetadata) info.usage = readUsage(chunk.usageMetadata);
    // A refused message arrives as a normal response with no text, not as an HTTP error.
    const blockReason = chunk.promptFeedback?.blockReason;
    if (blockReason) throw new BlockedError(blockReason);
    const text = chunk.text;
    if (text) yield text;
    const finish = chunk.candidates?.[0]?.finishReason;
    if (BLOCKED_FINISH.has(finish)) throw new BlockedError(finish);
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
        // Thinking tokens share this limit on thinking models, so keep thinking minimal.
        maxOutputTokens: 60,
        ...thinkingFor(env.gemini.titleModel, "MINIMAL"),
      },
    });
    const title = res.text?.split("\n")[0].replace(/^["'#*\s]+|["'.*\s]+$/g, "").trim();
    return title ? title.slice(0, 80) : fallback;
  } catch (err) {
    console.error("Title generation failed:", err.message);
    return fallback;
  }
}

const QUIZ_SCHEMA = {
  type: "object",
  properties: {
    question: { type: "string", description: "One short question that checks the key idea of the answer." },
    choices: { type: "array", items: { type: "string" }, minItems: 3, maxItems: 4 },
    answer: { type: "integer", description: "Index of the correct choice, from 0." },
    explanation: { type: "string", description: "One or two sentences on why the correct choice is right." },
  },
  required: ["question", "choices", "answer", "explanation"],
};

/**
 * One multiple-choice question that checks the learner understood a reply ("Check my understanding").
 * Returns { question, choices, answer, explanation, usage }. Throws if Gemini fails or the shape is wrong.
 */
export async function generateQuiz({ question, reply, profile }) {
  const model = env.gemini.model;
  const res = await ai.models.generateContent({
    model,
    contents: [
      {
        role: "user",
        parts: [{ text: `The learner asked:\n${question.slice(0, 4000)}\n\nDev Mate answered:\n${reply.slice(0, 8000)}` }],
      },
    ],
    config: {
      systemInstruction: `You write one multiple-choice question that checks whether a beginner programmer understood the key idea of an answer. Test understanding, not memory: ask what a small piece of code would do, why the fix works, or what would happen if something changed. 3 or 4 choices, exactly one correct, wrong choices should be common beginner misconceptions. Put any code in the question in backticks. Keep it short. ${
        profile?.replyLanguage ? `Write in ${profile.replyLanguage}, keeping code and technical terms in English.` : ""
      }`,
      temperature: 0.4,
      responseMimeType: "application/json",
      responseJsonSchema: QUIZ_SCHEMA,
      safetySettings: SAFETY_SETTINGS,
      ...thinkingFor(model, "LOW"),
    },
  });
  const quiz = JSON.parse(res.text ?? "");
  const choices = Array.isArray(quiz.choices) ? quiz.choices.map(String).slice(0, 4) : [];
  if (!quiz.question || choices.length < 2 || !(quiz.answer >= 0 && quiz.answer < choices.length)) {
    throw new Error("Gemini returned a quiz in the wrong shape.");
  }
  return {
    question: String(quiz.question),
    choices,
    answer: quiz.answer,
    explanation: String(quiz.explanation ?? ""),
    usage: readUsage(res.usageMetadata),
  };
}

/** Turns a Gemini SDK error into a message that tells the learner what to do. */
export const describeGeminiError = (err) => {
  if (err?.blocked) {
    return "Dev Mate can't help with that one. Try rephrasing your question, or ask about the code you're working on.";
  }
  if (err?.timedOut) return "The reply took too long, so Dev Mate stopped it. Try again, or ask a smaller question.";
  const status = err?.status ?? err?.code;
  if (status === 429) return "Gemini's rate limit was reached. Wait a minute, then send your message again.";
  if (status === 400 && /API key/i.test(err.message)) return "The Gemini API key is invalid. Check GEMINI_API_KEY in the server's .env file.";
  if (status === 404) return `The Gemini model "${env.gemini.model}" wasn't found. Set GEMINI_MODEL in .env to a model your key can use.`;
  if (status === 403) return "The Gemini API key doesn't have access to this model. Check GEMINI_API_KEY and GEMINI_MODEL in .env.";
  if (status >= 500) return "Gemini is having trouble right now. Try again in a moment.";
  return "Dev Mate couldn't get a reply from Gemini. Try sending your message again.";
};
