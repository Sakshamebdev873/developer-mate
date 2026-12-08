# Dev Mate architecture

How Dev Mate works today, end to end. Read this before changing the chat flow, the data model or auth. For setup and the route list, see the [README](../README.md). For the visual design, see [design/README.md](design/README.md). For what to build next, see [IMPROVEMENTS.md](IMPROVEMENTS.md).

## The big picture

```
Browser (React 19 + Vite)                     Express 5 API                         Outside services
┌──────────────────────────┐   cookie auth   ┌──────────────────────────┐
│ AuthContext  /auth/me    │ ──────────────► │ routes/authRoutes        │ ──► MongoDB (User)
│ ChatPage     /conversations ─────────────► │ routes/conversationRoutes│ ──► MongoDB (Conversation)
│ streamChat() POST /chat  │ ◄── SSE ─────── │ routes/chatRoutes        │ ──► Gemini (stream + title)
└──────────────────────────┘                 └──────────────────────────┘
```

- **One origin in production.** `server.js` serves `client/dist` and falls back to `index.html` for any non-`/api` path, so the cookie never crosses origins.
- **In development** Vite runs on 5173 and proxies `/api` to the API on `PORT` (5100). `npm run dev` starts both.

## Backend

| Layer | Files | Job |
|---|---|---|
| Config | `config/env.js` | Loads `.env`, exits if `MONGO_URL`, `JWT_SECRET` or `GEMINI_API_KEY` is missing, exports one `env` object |
| Routes | `routes/*.js` | Wire paths to controllers; attach `requireAuth` and rate limiters |
| Controllers | `controllers/*.js` | Validate input, talk to models and services, shape JSON |
| Services | `services/gemini.js`, `services/legacyMigration.js` | All Gemini calls and prompts; one-off migration of old Cohere-era chats |
| Models | `models/User.js`, `models/Conversation.js` | Mongoose schemas |
| Middleware | `middleware/requireAuth.js`, `middleware/errorHandler.js` | Cookie → `req.userId`; one place that turns errors into `{ msg }` |
| Utils | `utils/auth.js`, `utils/errors.js` | bcrypt, JWT, cookie options; `AppError` helpers (`badRequest`, `notFound`…) |

Express 5 catches rejected promises from async handlers, so controllers simply `throw badRequest("…")` and `errorHandler` sends the response. Every error message is written for the learner, not the developer.

### Data model

```
User                              Conversation
─────────────                     ──────────────────────────────
_id                               _id
name        (≤60)                 user      → User._id  (indexed)
email       (unique, lowercase)   title     (≤120, Gemini-written)
password    (bcrypt, select:false)mode      mentor|debug|explain|review
createdAt / updatedAt             pinned    bool
                                  messages  [ { _id, role: user|model,
                                                content, mode, stopped,
                                                createdAt } ]
                                  createdAt / updatedAt
Index: { user: 1, pinned: -1, updatedAt: -1 }  (sidebar order)
```

Messages are **embedded** in their conversation. That keeps "load a chat" to one read, but a conversation can't grow past MongoDB's 16 MB document limit and search has to scan message text (see IMPROVEMENTS.md, §4).

### Auth

1. `POST /auth/register` or `/auth/login` checks the password with bcrypt (cost 10).
2. `setAuthCookie` signs an HS256 JWT with `jose` (`sub` = user id, 7-day expiry) and stores it in the `devmate_token` cookie: `httpOnly`, `sameSite=lax`, `secure` in production.
3. `requireAuth` verifies the token and sets `req.userId`. It does not look the user up, so a token stays valid until it expires even after logout elsewhere.
4. `optionalAuth` is used only by `GET /auth/me`, which returns `{ user: null }` to visitors instead of a 401.
5. Login and register share a limiter: 20 attempts per 15 minutes per IP.

On every login, `migrateLegacySessions` moves any old `chatSessions` array on the user document into `Conversation` documents, then unsets the field.

### The chat request (the important one)

`POST /api/v1/chat` with `{ conversationId?, message?, mode?, regenerate? }`. Rate-limited to 15 per minute per user.

```
validate input ─► load or create Conversation ─► push user message (or pop last reply on regenerate)
      │
      ▼
save ─► open SSE stream ─► send `meta` ─► (new chat? start generateTitle in parallel)
      │
      ▼
for await chunk of streamReply(...)  ──► send `delta` { text }      ◄── client Stop / tab close aborts
      │
      ▼
push model message (stopped=true if aborted or failed) ─► await title ─► save
      │
      ▼
send `title` (new chats) ─► send `error` (if any) ─► send `done` { message } ─► end
```

Details worth knowing:

- **Two saves.** The user message is saved before Gemini is called, so a failed reply never loses what the learner typed. The reply is saved after the stream ends.
- **Partial replies are kept.** If the learner presses Stop, the text so far is saved with `stopped: true`, and the client shows "Stopped before the reply finished."
- **Regenerate** pops trailing `model` messages and answers the last user message again. The client also uses it as "Try again" after an error.
- **History.** `streamReply` sends the last 30 non-empty messages (`HISTORY_LIMIT`), with a system instruction built from `BASE_PERSONA` plus the mode's instructions. Temperature is 0.6.
- **Titles** come from `GEMINI_TITLE_MODEL` (flash-lite), and fall back to the first 48 characters of the message if that call fails.
- **Errors** from the Gemini SDK go through `describeGeminiError`, which maps 429/400/403/404/5xx to a sentence that says what to do.

### SSE event contract

| Event | Payload | When |
|---|---|---|
| `meta` | `{ conversation: {id,title,mode,pinned,isNew,…}, userMessage }` | Once, before any text |
| `delta` | `{ text }` | Many times |
| `title` | `{ title }` | Once, only for a new conversation |
| `error` | `{ msg }` | Gemini failed, or the reply was empty |
| `done` | `{ message }` or `{ message: null }` | Always last |

Validation errors (bad mode, empty or too-long message, unknown conversation) are thrown **before** the stream opens, so they arrive as a normal JSON `{ msg }` with a 4xx status.

### Prompting

`services/gemini.js` owns every prompt:

- `BASE_PERSONA`: plain language, teach rather than just answer, fenced code with language tags, ask one focused question when information is missing, never invent APIs.
- **Well-being:** when the learner sounds stressed, the model opens with a paragraph tagged `[care]`. The prompt tells the model the app strips the tag and highlights that paragraph. *(As of this writing the client does neither; see IMPROVEMENTS.md, §1.)*
- `MODE_INSTRUCTIONS`: one block each for mentor, debug, explain and review.

## Frontend

| Area | Files | Job |
|---|---|---|
| Routing | `App.jsx` | `/`, `/login`, `/signup`, `/chat/:id?`, 404. `RequireAuth` and `GuestOnly` guards. `ChatPage` is lazy-loaded |
| Session | `context/AuthContext.jsx` | Calls `/auth/me` on load; exposes `user`, `login`, `register`, `logout`, `deleteAccount` |
| API | `lib/api.js` | Axios instance for JSON routes; `streamChat()` reads the SSE body with `fetch` + `ReadableStream` (EventSource can't POST) |
| Modes | `lib/modes.js` | Label, icon, hint, placeholder and starter prompt per mode. Must match `MODES` in `models/Conversation.js` |
| Chat screen | `pages/ChatPage.jsx` | Sidebar list, open conversation, optimistic messages, send/stop/regenerate, rename/pin/delete |
| Pieces | `components/chat/*` | `Sidebar`, `Message`, `Markdown` (react-markdown + GFM), `CodeBlock` (Prism, 22 languages, copy), `Composer`, `Menu`, `EmptyState` |

### How sending works in the client

1. `run()` adds a temporary user message and an empty reply to `active.messages` straight away.
2. `onMeta` swaps in the saved user message and conversation id. For a new chat it navigates to `/chat/:id` and sets `skipLoadRef` so the page doesn't reload what it already has.
3. `onDelta` appends text to the temporary reply. `onDone` replaces it with the saved message.
4. If the request fails before `meta`, the message is removed and put back in the composer, so nothing is lost.
5. The view sticks to the bottom while streaming, unless the learner has scrolled more than 80 px up.

## Limits in one place

| Limit | Value | Where |
|---|---|---|
| Message length | 12,000 chars | `chatController.js` `MAX_MESSAGE_LENGTH`, `Composer.jsx` `MAX_LENGTH` (keep in sync) |
| JSON body | 100 kb | `server.js` |
| History sent to Gemini | 30 messages | `services/gemini.js` `HISTORY_LIMIT` |
| Chat rate | 15 / minute / user | `routes/chatRoutes.js` |
| Login / register rate | 20 / 15 minutes / IP | `routes/authRoutes.js` |
| Sidebar list | 200 conversations | `conversationController.js` |
| Search query | 100 chars | `conversationController.js` |
| Session | 7 days | `utils/auth.js` |
