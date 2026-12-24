import axios from "axios";

export const api = axios.create({
  baseURL: "/api/v1",
  withCredentials: true,
  headers: { "Cache-Control": "no-store" },
});

// Called when the server says the session has ended (it expired, or they logged out everywhere).
let sessionEnded = () => {};
export const onSessionEnded = (fn) => {
  sessionEnded = fn;
};
api.interceptors.response.use(undefined, (err) => {
  if (err?.response?.status === 401) sessionEnded();
  return Promise.reject(err);
});

const OFFLINE = "Can't reach the Dev Mate server. Check that it's running, then try again.";
const DROPPED = "The connection dropped before the reply finished. Try again.";

/** The server's message for a failed request, or a fallback that says what to do. */
export const errorMessage = (err, fallback = "Something went wrong. Try again.") => {
  if (err?.response?.data?.msg) return err.response.data.msg;
  if (err?.code === "ERR_NETWORK") return OFFLINE;
  return err?.message || fallback;
};

// Limits the server owns (GET /config). The defaults are only used until it answers.
export const DEFAULT_CONFIG = { maxMessageLength: 12000, dailyMessages: null };
let configPromise = null;
export const loadConfig = () => {
  configPromise ??= api
    .get("/config")
    .then(({ data }) => ({ ...DEFAULT_CONFIG, ...data }))
    .catch(() => {
      configPromise = null;
      return DEFAULT_CONFIG;
    });
  return configPromise;
};

/** Splits an SSE text block into { event, data }, or null for comments (": ping") and empty blocks. */
export function parseEvent(raw) {
  let event = "message";
  let data = "";
  for (const line of raw.split("\n")) {
    if (line.startsWith("event:")) event = line.slice(6).trim();
    else if (line.startsWith("data:")) data += line.slice(5).trim();
  }
  if (!data) return null;
  return { event, data: JSON.parse(data) };
}

/**
 * Sends a chat message and reads the streamed reply.
 * Calls handlers.onMeta / onDelta / onReset / onTitle / onError / onDone as Server-Sent Events arrive.
 * Pass an AbortSignal to stop generating. Throws if the connection drops before `done`.
 */
export async function streamChat(body, handlers, signal) {
  const res = await fetch("/api/v1/chat", {
    method: "POST",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
    signal,
  }).catch((err) => {
    throw err.name === "AbortError" ? err : new Error(OFFLINE);
  });

  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    const err = new Error(data.msg || `The server answered with an error (${res.status}). Try again.`);
    err.status = res.status;
    if (res.status === 401) sessionEnded();
    throw err;
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  let finished = false;

  const dispatch = (raw) => {
    const parsed = parseEvent(raw.replace(/\r/g, ""));
    if (!parsed) return;
    const { event, data } = parsed;
    if (event === "done") finished = true;
    handlers[`on${event[0].toUpperCase()}${event.slice(1)}`]?.(data);
  };

  for (;;) {
    const { value, done } = await reader.read().catch((err) => {
      if (err.name === "AbortError") throw err;
      if (finished) return { done: true };
      throw new Error(DROPPED);
    });
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    let idx;
    while ((idx = buffer.indexOf("\n\n")) !== -1) {
      dispatch(buffer.slice(0, idx));
      buffer = buffer.slice(idx + 2);
    }
  }
  if (buffer.trim()) dispatch(buffer);
  if (!finished) throw new Error(DROPPED);
}
