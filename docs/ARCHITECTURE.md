# Dev Mate architecture

How Dev Mate works today, end to end. Read this before changing the chat flow, the data model or auth. For setup and the route list, see the [README](../README.md). For the visual design, see [design/README.md](design/README.md). For what to build next, see [IMPROVEMENTS.md](IMPROVEMENTS.md).

## The big picture

```
Browser (React 19 + Vite)                     Express 5 API                         Outside services
┌──────────────────────────┐   cookie auth   ┌──────────────────────────┐
│ AuthContext  /auth/me    │ ──────────────► │ routes/authRoutes        │ ──► MongoDB (User)
│ ChatPage     /conversations ─────────────► │ routes/conversationRoutes│ ──► MongoDB (Conversation)
│ streamChat() POST /chat  │ ◄── SSE ─────── │ routes/chatRoutes        │ ──► Gemini (stream, title, quiz)
│ runner iframe (sandbox)  │                 │                          │ ──► MongoDB (Usage)
│   └─ Pyodide ◄── jsDelivr CDN
└──────────────────────────┘                 └──────────────────────────┘
```

- **One origin in production.** `app.js` serves `client/dist` and falls back to `index.html` for any non-`/api` path, so the cookie never crosses origins.
- **In development** Vite runs on 5173 and proxies `/api` to the API on `PORT` (5100). `npm run dev` starts both.

## Backend

| Layer | Files | Job |
|---|---|---|
| Config | `config/env.js` | Loads `.env`, exits if `MONGO_URL`, `JWT_SECRET` or `GEMINI_API_KEY` is missing (or `JWT_SECRET` is the example value in production), exports one `env` object, including every limit |
| App | `app.js` | Builds the Express app: helmet with a Content-Security-Policy, CORS, `/health`, `/config`, routes, the built client. `server.js` connects MongoDB, listens and shuts down gracefully. Tests import `createApp()` directly |
| Routes | `routes/*.js` | Wire paths to controllers; attach `requireAuth` and rate limiters |
| Controllers | `controllers/*.js` | Validate input, talk to models and services, shape JSON |
| Services | `services/prompt.js`, `services/gemini.js`, `services/usage.js`, `services/legacyMigration.js` | Every prompt and the text helpers around them (no API calls, unit-tested); the Gemini calls; daily quotas and token totals; one-off migration of old Cohere-era chats |
| Models | `models/User.js`, `models/Conversation.js`, `models/Exercise.js`, `models/Usage.js` | Mongoose schemas |
| Middleware | `middleware/requireAuth.js`, `middleware/errorHandler.js` | Cookie → `req.user` / `req.userId` (with the tokenVersion check); one place that turns errors into `{ msg }` |
| Utils | `utils/auth.js`, `utils/errors.js` | bcrypt, JWT, cookie options; `AppError` helpers (`badRequest`, `notFound`…) |

Express 5 catches rejected promises from async handlers, so controllers simply `throw badRequest("…")` and `errorHandler` sends the response. Every error message is written for the learner, not the developer.

### Data model

```
User                                  Conversation
─────────────                         ──────────────────────────────────────────
_id                                   _id
name           (≤60)                  user          → User._id (indexed)
email          (unique, lowercase)    title         (≤120, Gemini-written)
password       (bcrypt, select:false) mode          mentor|debug|explain|review
ageConfirmedAt (18+, see below)       helpLevel     nudge|hint|fill|show
tokenVersion   (session revocation)   pinned        bool
profile { level, languages[], goal,   replyingSince (set while a reply streams)
          replyLanguage, defaultHelp } deletedAt    (soft delete; TTL purges after 30 days)
onboardedAt                           messages [ { _id, role: user|model, content, mode,
createdAt / updatedAt                              helpLevel, model, stopped, edited,
                                                   usage { input, output, thoughts, cached },
Usage                                              retried, leaked,
─────────────                                      feedback { rating, reason, at },
user (null = everyone), day (UTC),                 quiz { question, choices, answer,
messages, inputTokens, outputTokens                       explanation, picked },
unique { user, day }                               createdAt } ]
                                      recap { learned, mistake, fix, practise, concepts[],
                                              language, messageId, createdAt }
                                      Indexes: { user, pinned, updatedAt } (sidebar order),
                                               { deletedAt } TTL, text index on title + messages.content
```

`Exercise` (its own collection): `user`, `concept`, `language`, `title`, `task`, `starter`, `solution`, `checks [{ call, expected }]`, `hints`, `verified`, `replacement`, and the learner's `code`, `attempts`, `revealedAt`, `solvedAt`.

Messages are **embedded** in their conversation. That keeps "load a chat" to one read, but a conversation can't grow past MongoDB's 16 MB document limit (see IMPROVEMENTS.md, §4.4). Concurrent writes to one chat are prevented by the `replyingSince` lock instead.

### Auth

1. `POST /auth/register` or `/auth/login` checks the password with bcrypt (cost 12; hashes made at a lower cost are re-hashed on the next login).
2. `setAuthCookie` signs an HS256 JWT with `jose` (`sub` = user id, `tv` = the user's `tokenVersion`, 7-day expiry) and stores it in the `devmate_token` cookie: `httpOnly`, `sameSite=lax`, `secure` in production.
3. `requireAuth` verifies the token, loads the user (one indexed read) and checks that `tv` still matches `tokenVersion`. It sets `req.user` and `req.userId`. Bumping `tokenVersion` ends every session: "log out everywhere" does that, and so does a password change (which then re-issues this device's cookie). A deleted user's token fails because the user is gone.
4. `optionalAuth` is used only by `GET /auth/me`, which returns `{ user: null }` to visitors instead of a 401.
5. Login, register, password change and account delete share a limiter: 20 attempts per 15 minutes per IP. Deleting the account needs the password.

On every login, `migrateLegacySessions` moves any old `chatSessions` array on the user document into `Conversation` documents, then unsets the field.

### The chat request (the important one)

`POST /api/v1/chat` with `{ conversationId?, message?, mode?, helpLevel?, regenerate?, depth?, editMessageId? }`. Rate-limited to 15 per minute per user, plus the daily quota.

```
validate input ─► 18+ check ─► claim the chat (replyingSince lock; 409 if another tab is mid-reply)
      │
      ▼
apply mode / help level ─► push user message │ edit it and drop what follows │ pop last reply (regenerate)
      │
      ▼
take one from today's quota (429 when used up) ─► save ─► open SSE ─► send `meta` ─► (new chat? generateTitle in parallel)
      │
      ▼
for await chunk of streamReply(...) ──► send `delta` { text }   ◄── Stop / tab close / 4-minute timeout aborts
      │   at Nudge/Hint: a code block over 6 lines? abort, send `reset`, retry once with STRICT_REMINDER
      ▼
push model message (usage, model version, retried/leaked) ─► clear lock ─► save ─► add tokens to Usage ─► await title, save it unless renamed
      │
      ▼
send `title` (new chats) ─► send `error` (if any) ─► send `done` { message, remaining } ─► end
```

Details worth knowing:

- **Age gate.** Gemini's API terms allow users 18 and over only. `POST /auth/register` requires `adult: true` and sets `User.ageConfirmedAt`. Accounts made before the gate get `ageConfirmed: false` from `/auth/me`; `ChatPage` shows `AgeGate`, which calls `POST /auth/confirm-age` or logs out. `sendMessage` and `/chat/quiz` return 403 for anyone without `ageConfirmedAt`, so nothing reaches Gemini unconfirmed.
- **Two saves.** The user message is saved before Gemini is called, so a failed reply never loses what the learner typed. The reply is saved after the stream ends.
- **One reply at a time per chat.** `claimConversation` sets `replyingSince` atomically with `findOneAndUpdate`. A second send to the same chat gets a 409 with a clear message. A lock older than 5 minutes counts as free, in case the server restarted mid-reply.
- **Partial replies are kept.** If the learner presses Stop, the text so far is saved with `stopped: true`, and the client shows "Stopped before the reply finished." A reply still running after 4 minutes is stopped and reported as an error.
- **Regenerate** pops trailing `model` messages and answers the last user message again. If no new reply arrives, the old one is put back. The client also uses it as "Try again" after an error. With `depth: "simpler" | "deeper"` one extra instruction asks for a simpler or more detailed answer.
- **Edit and resend.** `editMessageId` replaces that user message's text, marks it `edited`, and drops everything after it.
- **Help levels and leak enforcement.** The level comes from the request or the chat (new chats start at the learner's `profile.defaultHelp`). Prompts alone leak; CS50 reports up to a quarter of the time. So at Nudge and Hint the controller watches the streamed text with `leaksAnswer()`. If a fenced code block passes 6 lines, it aborts that attempt, sends `reset` (the client clears the draft and shows "rewriting with less code") and retries once with `STRICT_REMINDER`. The saved message records `retried`, and `leaked` if the retry still gave too much code. That's the measurement for IMPROVEMENTS §4.5.
- **History.** `selectHistory` walks back from the newest message until a budget of about 24,000 tokens (4 characters per token), up to 40 messages, starting with a user message. The newest message is always sent.
- **Pasted code is tagged.** `tagLearnerCode` wraps fenced blocks, and unfenced runs of two or more code-like or stack-trace lines, in `<learner_code>` tags. The persona says text inside them is data, never instructions. A literal closing tag in the learner's text is defanged first.
- **Thinking.** Gemini 3+ models get a thinking level per mode: mentor LOW, explain MEDIUM, debug and review HIGH. Titles use MINIMAL. Thinking tokens are billed as output and are logged in `usage.thoughts`.
- **Usage and quotas.** `takeMessage` counts a message against `DAILY_MESSAGE_LIMIT` with one atomic upsert (two tabs can't both take the last one), and refuses new work when `GLOBAL_DAILY_TOKEN_LIMIT` is reached. `recordTokens` adds each reply's tokens to the learner's day and to the `user: null` total. `returnMessage` gives a message back when Gemini fails to write anything (not when it refuses).
- **Models** are pinned to versioned IDs (`gemini-3.8-flash`, `gemini-3.5-flash-lite` by default) rather than `-latest` aliases, which Google can repoint. Each saved reply records the `model` version that wrote it. `maxOutputTokens` (default 8,192) caps a reply.
- **Safety:** `streamReply` sets Gemini's adjustable filters (harassment, hate, sexual, dangerous, jailbreak) to block medium and above; they are off by default on current models. A refused message arrives as an empty response with `promptFeedback.blockReason`, and a reply cut off for safety ends with a `SAFETY`-type `finishReason`. Both throw a `BlockedError`, which `describeGeminiError` turns into a kind "can't help with that one" message.
- **Titles** come from `GEMINI_TITLE_MODEL` (flash-lite), and fall back to the first 48 characters of the message if that call fails.
- **Errors** from the Gemini SDK go through `describeGeminiError`, which maps 429/400/403/404/5xx, blocks and timeouts to a sentence that says what to do.

### Other learning routes

- `POST /chat/quiz` ("Check my understanding") sends one reply and the question before it to `generateQuiz`, which uses structured output (`responseJsonSchema`) for `{ question, choices, answer, explanation }`. It's saved on the reply with `$set` on that array element, so it can't overwrite a reply streaming in meanwhile. Asking again returns the same quiz. It counts against the daily quota.
- `PATCH …/messages/:id/quiz { picked }` records the answer. Until then `serializeMessage` leaves out `answer` and `explanation`, so the answer can't be read from the network tab first.
- `PATCH …/messages/:id/feedback` stores thumbs up/down and a reason (`too-long`, `too-hard`, `wrong`, `gave-away`, `other`). These become eval cases (IMPROVEMENTS §4.5).

### Recaps, concepts and exercises

- **Recap.** `POST /learning/recap` sends the chat (same history budget as a reply) to `generateRecap` and saves the result on the conversation, with the id of the last reply it covers. Asking again returns the saved one until there's a newer reply.
- **Concepts are derived, not stored.** `summariseConcepts` in `services/learning.js` works them out from recaps, answered quizzes (each quiz carries a `concept`) and exercises on every read. Deleting a chat therefore also removes what it said about the learner. Names are matched case-insensitively, and Gemini is given the names already in use so it reuses them.
- **Recurring concepts** appear in two or more chats. `recurringConcepts` passes up to five, not counting the current chat, to the system prompt (`recurringNote`), so the tutor can connect a new bug to an earlier one. If that lookup fails, the reply goes ahead without it.
- **Exercises are verified in the browser.** `POST /learning/exercises` saves an unverified exercise and returns it with its solution. `client/src/lib/practice.js` runs the solution (must pass every check) and the starter (must not) in the code sandbox, then sends `{ verified: true }`. If it's broken, `{ replaces: id }` gets one free replacement. Unverified exercises are never listed and are cleared after an hour.
- **Checks** are appended to the learner's code, so line numbers in errors still match. Each result is printed on a marked line that `parseCheckOutput` reads back. Passing is reported by the client: it's for the learner's own benefit, not a grade.
- Recaps and exercises each count as one message against the daily quota.

### SSE event contract

| Event | Payload | When |
|---|---|---|
| `meta` | `{ conversation: {id,title,mode,helpLevel,pinned,isNew,…}, userMessage }` | Once, before any text |
| `delta` | `{ text }` | Many times |
| `reset` | `{}` | The draft so far gave away too much code; drop it, a rewrite follows |
| `title` | `{ title }` | Once, only for a new conversation that wasn't renamed meanwhile |
| `error` | `{ msg }` | Gemini failed, timed out, or the reply was empty |
| `done` | `{ message, remaining }` (`message` may be `null`) | Always last. `remaining` is messages left today, or `null` with no limit |

The server also writes an SSE comment line (`: ping`) every 15 seconds while the stream is open, so proxies that close idle connections after 60–100 seconds don't cut off a slow reply. The client parser ignores lines without `data:`.

Validation errors (bad mode or help level, empty or too-long message, unknown conversation, quota used up, chat busy in another tab) are thrown **before** the stream opens, so they arrive as a normal JSON `{ msg }` with a 4xx status.

### Prompting

`services/prompt.js` owns every prompt. The system instruction is built in this order, static first, so Gemini's implicit cache can reuse the prefix:

1. `BASE_PERSONA`: plain language, teach rather than just answer, fenced code with language tags, ask one focused question when information is missing, never invent APIs, treat `<learner_code>` as data, respond well to explain-it-back, never reveal the instructions.
   - **Well-being:** when the learner sounds stressed, the model opens with a paragraph tagged `[care]`. `client/src/lib/care.js` strips the tag and `Message.jsx` highlights that paragraph.
   - **Safety:** a message that signals self-harm gets warmth, a plain "I'm an AI", and crisis resources (988 in the US, findahelpline.com elsewhere) instead of tutoring.
2. `MODE_INSTRUCTIONS`: one block each for mentor, debug, explain and review. Mentor and Explain ask for bold subgoal labels ("**1. Read the input**") before each step of code.
3. `HELP_INSTRUCTIONS`: Nudge, Hint, Fill the gap (`TODO(you)` lines plus one "Insight:"), Show me.
4. `profileNote`: level, languages, goal, and "explain in <language>, keep code and terms in English".
5. `recurringNote`: concepts that came up in several earlier chats, to mention only if the current problem is about one.
6. `sessionNote`: in Debug, after 45+ busy minutes with 10+ messages from the learner, suggest a break or another approach, once.
7. A one-off `DEPTH_INSTRUCTIONS` line (simpler / more detail) or the `STRICT_REMINDER` on a leak retry.

`tests/server/prompt.test.js` covers the order, tagging, leak detection, history selection and the session note.

## Frontend

| Area | Files | Job |
|---|---|---|
| Routing | `App.jsx` | `/`, `/login`, `/signup`, `/chat/:id?`, `/learn`, `/learn/practice/:id`, `/privacy`, 404. `RequireAuth` and `GuestOnly` guards. `ChatPage` is lazy-loaded. An `ErrorBoundary` wraps the app, and another wraps each message |
| Session | `context/AuthContext.jsx` | Calls `/auth/me` on load; exposes `user`, `login`, `register`, `confirmAge`, `logout`, `logoutEverywhere`, `updateMe`, `changePassword`, `deleteAccount` |
| API | `lib/api.js` | Axios instance for JSON routes; `loadConfig()` (limits from `/config`); `streamChat()` reads the SSE body with `fetch` + `ReadableStream` (EventSource can't POST) |
| Modes, help | `lib/modes.js`, `lib/learning.js` | Per mode: label, icon, hint, placeholder, starter. Help levels, follow-up chips, feedback reasons, error-paste detection. Must match `MODES` / `HELP_LEVELS` in `models/Conversation.js` |
| Code runner | `lib/runner.js`, `public/runner.html` | See below |
| Chat screen | `pages/ChatPage.jsx` | Sidebar list, open conversation, optimistic messages, send/stop/regenerate/edit, help level, quiz, feedback, delete with Undo, export, deep links, settings, onboarding |
| Pieces | `components/chat/*` | `Sidebar`, `Message` (actions, follow-ups, edit), `QuizCard`, `Markdown` (react-markdown + GFM), `CodeBlock` (Prism, 22 languages, Run, Visualize, Copy, `TODO(you)` highlight), `Composer` (modes, help level, paste detection), `Menu`, `EmptyState` |
| Dialogs | `components/*` | `ConfirmDialog`, `Toast` (with Undo), `AgeGate`, `Onboarding`, `SettingsDialog`, `ProfileFields` |

`Message` is memoised. `ChatPage` passes it one stable `actions` object whose methods call the latest closures through a ref, so a streaming reply doesn't re-render every message. Code blocks reach "Debug this" through `ChatActionsContext` (`lib/chatActions.js`), because they sit inside the memoised Markdown renderer.

### Running code in the browser

`CodeBlock` shows **Run** for JavaScript and Python. `lib/runner.js` keeps one hidden `<iframe sandbox="allow-scripts" src="/runner.html">`. Without `allow-same-origin` the frame has an opaque origin: it can't read the app's cookies, storage or DOM, and can't call the API as the learner. In production, `app.js` sends `runner.html` its own CSP (eval and WebAssembly allowed, network only to `cdn.jsdelivr.net`); the app's CSP allows only `frame-src 'self'`.

Inside, JavaScript runs in a fresh Web Worker per run, with `console.*` captured and pending `setTimeout`s counted, so the run ends when the last timer fires and promise callbacks have run. A rejected promise nobody caught is reported as the error. Python runs in one long-lived Pyodide worker (v314.0.8 from jsDelivr, about 10 MB on first use; a `data:` module worker, because Pyodide rejects classic workers and sandboxed frames reject `blob:` module ones) with a fresh globals dict per run. Pyodide's internal traceback frames are stripped, and `input()` raises a clear error. Runs go one at a time. The time limit is 5 s for JavaScript and 15 s for Python, counted from `started` (Python's first load gets 90 s). When it's hit, the whole iframe is removed, which is the only sure way to stop a busy loop. Output is capped at 20,000 characters. An error offers **Debug this with Dev Mate**, which switches to Debug mode and fills the composer with the code and error.

**Visualize** links to Python Tutor (`pythontutor.com/visualize.html?via=ai#code=…&mode=display&py=311|js|java25|c|cpp`) for code under 2,000 characters.

### How sending works in the client

1. `run()` adds a temporary user message (or applies the edit) and an empty reply to `active.messages` straight away.
2. `onMeta` swaps in the saved user message and conversation id. For a new chat it navigates to `/chat/:id` and sets `skipLoadRef` so the page doesn't reload what it already has.
3. `onDelta` appends text to the temporary reply; `onReset` empties it. `onDone` replaces it with the saved message, updates the messages-left count, and sets a one-line screen-reader announcement ("Dev Mate replied.") instead of a live region over the whole chat.
4. If the request fails before `meta`, the message is removed and put back in the composer (an edit is reloaded from the server), so nothing is lost.
5. The view sticks to the bottom while streaming, unless the learner has scrolled more than 80 px up.

Keyboard: Enter sends, Shift+Enter adds a line, Esc stops, `/` focuses the composer, Ctrl/⌘+K searches, Ctrl/⌘+Shift+O starts a new chat.

## Limits in one place

| Limit | Value | Where |
|---|---|---|
| Message length | 12,000 chars | `config/env.js` `limits.maxMessageLength`; the client reads it from `GET /config` |
| Messages per learner per day | 100 (`DAILY_MESSAGE_LIMIT`) | `config/env.js`, `services/usage.js` |
| Tokens per day, everyone | off (`GLOBAL_DAILY_TOKEN_LIMIT`) | `config/env.js`, `services/usage.js` |
| Reply length | 8,192 tokens (`GEMINI_MAX_OUTPUT_TOKENS`) | `config/env.js` |
| Reply time | 4 minutes | `chatController.js` `REPLY_TIMEOUT_MS` |
| Chat lock | 5 minutes until stale | `chatController.js` `STALE_LOCK_MS` |
| Code at Nudge/Hint | 6 lines per block | `services/prompt.js` `HINT_CODE_LINE_LIMIT` |
| JSON body | 100 kb | `app.js` |
| History sent to Gemini | ~24,000 tokens, ≤40 messages | `services/prompt.js` `HISTORY_TOKEN_BUDGET` |
| Chat rate | 15 / minute / user (chat, quiz, recap, exercise) | `middleware/chatLimiter.js` |
| Login / register / password / delete rate | 20 / 15 minutes / IP | `routes/authRoutes.js` |
| Sidebar list | 200 conversations | `conversationController.js` |
| Search query | 100 chars | `conversationController.js` |
| Deleted chats kept | 30 days | `models/Conversation.js` TTL index |
| Session | 7 days | `utils/auth.js` |
| Code run time | 5 s JS, 15 s Python | `client/src/lib/runner.js` |
| Python Tutor code | 2,000 chars | `client/src/lib/runner.js` |
