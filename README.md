# Dev Mate: a coding mentor for beginners

Dev Mate is a MERN chat app where beginner developers get patient, step-by-step coding help from Google Gemini. It explains bugs, writes commented example code, and notices when you sound stressed or stuck.

## Features

- **Streaming replies** from Gemini, shown as they're written. Stop a reply at any time, or regenerate it.
- **Four modes**, switchable per message:
  - Mentor: questions, examples, what to learn next
  - Debug: root cause, the smallest fix, how to spot it next time
  - Explain: walks through code or a concept in plain words
  - Review: kind, prioritised code review
- **How much help?** The learner picks a help level per chat: *Nudge* (where to look, no code), *Hint* (the idea of the fix), *Fill the gap* (most of the code, with the key line left as `TODO(you)`), or *Show me* (the full fix). "Give me a bigger hint" steps up one level. At Nudge and Hint the server checks the reply as it streams: if a long code block starts to appear, it throws that draft away and rewrites it once with a stricter reminder.
- **Built to make learners think**: "Check my understanding" writes a multiple-choice question about a reply (the answer is only revealed after picking), follow-up chips suggest the next question, "Explain it back" lets the learner put the fix in their own words, and explanations use numbered subgoal labels.
- **What you've learned**: "What did I learn?" writes a short recap of a chat and tags it with concepts. The `/learn` page collects them, together with quiz answers, and shows which concepts keep coming back. Dev Mate is told about those, so it can point out "this is the same idea as before".
- **Practice exercises**: "Practise" writes a small Python or JavaScript exercise on a concept, with hints and checks that run in the browser. Before the learner sees it, the browser runs the solution against the checks; an exercise that fails its own checks is replaced once, free.
- **Learner profile**: three optional first-run questions (level, languages, goal), plus an "explain in my language" setting and a default help level. They go into the prompt so answers start at the right level.
- **Run code in the browser**: JavaScript and Python (Pyodide) code blocks have a Run button. Code runs in a sandboxed iframe and Web Worker, with a time limit; an error has a "Debug this with Dev Mate" button. "Visualize" opens Python, JavaScript, Java and C/C++ in Python Tutor.
- **Edit and resend** any of your messages; **Simpler** / **More detail** rewrites of a reply; thumbs up/down with a reason.
- **Well-being check-ins**: when a message sounds frustrated or self-doubting, Dev Mate acknowledges it before the technical help. Long Debug sessions get a gentle nudge to take a break, and a message that signals self-harm gets crisis resources instead of tutoring.
- **Saved conversations** with Gemini-written titles. Search (titles by substring, messages by word), rename, pin, export as Markdown, and delete with Undo.
- **Markdown answers** with syntax-highlighted code blocks and a copy button.
- **Accounts**: sign up, log in, log out, log out everywhere, change name and password, download all your data, delete all chats, delete account (needs the password). Dev Mate is for people 18 and over, because Google's Gemini API terms allow adults only: sign-up asks for confirmation, accounts made before that are asked once, and `/chat` refuses anyone who hasn't confirmed.
- **Daily limits**: each learner gets a number of messages per day (default 100, shown when it runs low), and an optional global token cap pauses Dev Mate for the day instead of running up an unbounded bill.
- Chats saved by the old Cohere version move into the new format automatically the first time you log in.

## Tech stack

| Layer | Tech |
|---|---|
| Frontend | React 19, Vite, Tailwind CSS v4, React Router 7, react-markdown |
| Backend | Node.js, Express 5, Mongoose |
| AI | Google Gemini via `@google/genai` (streaming over Server-Sent Events) |
| Auth | bcrypt (cost 12) and an HS256 JWT (`jose`) in an httpOnly cookie, rate-limited login, revocable sessions |
| Tests | Vitest, Supertest, mongodb-memory-server; GitHub Actions CI |

## Getting started

```bash
npm run setup-project      # install server and client dependencies
cp .env.example .env       # then fill in the values
npm run dev                # API (nodemon) and client (Vite) together
```

Open http://localhost:5173.

Deep links open a new chat ready to go, which is handy for a README or a teacher: `/chat?mode=debug&help=hint&prompt=My%20loop%20never%20ends`.

### Tests

```bash
npm test                   # server: auth, chat streaming, limits, prompts (in-memory MongoDB, fake Gemini)
npm test --prefix client   # client: SSE parsing, care line, export, runner helpers
```

The first server run downloads a MongoDB binary for `mongodb-memory-server`. CI (`.github/workflows/ci.yml`) runs both, plus lint and the client build.

### Environment variables

| Name | Required | What it's for |
|---|---|---|
| `MONGO_URL` | yes | MongoDB connection string |
| `JWT_SECRET` | yes | Long random string that signs login sessions |
| `GEMINI_API_KEY` | yes | Key from https://aistudio.google.com/apikey |
| `GEMINI_MODEL` | no | Chat model. Default: `gemini-3.8-flash`. Use a versioned ID, not a `-latest` alias, which Google can repoint |
| `GEMINI_TITLE_MODEL` | no | Model that writes chat titles. Default: `gemini-3.5-flash-lite` |
| `PORT` | no | API port. Default: `5100`. The Vite proxy reads it too |
| `CLIENT_ORIGIN` | no | Allowed CORS origin. Default: `http://localhost:5173` |
| `GEMINI_MAX_OUTPUT_TOKENS` | no | Most tokens one reply may use, thinking included. Default: `8192` |
| `DAILY_MESSAGE_LIMIT` | no | Messages per learner per UTC day. Default: `100`. `0` turns it off |
| `GLOBAL_DAILY_TOKEN_LIMIT` | no | Gemini tokens across everyone per UTC day before Dev Mate pauses. Default: `0` (off) |

`.env` is git-ignored. Never commit it.

### Production

```bash
npm run build              # builds client/dist
NODE_ENV=production npm start
```

The API serves the built client from the same origin. In production the login cookie is sent only over HTTPS. On `SIGTERM` the server stops taking connections and lets streaming replies finish (up to 25 seconds) before exiting.

Or with Docker: `docker build -t dev-mate . && docker run --env-file .env -p 5100:5100 dev-mate`. `GET /api/v1/health` returns 503 when MongoDB is down.

Use a paid-tier Gemini API key: on the unpaid tier Google may use prompts to improve its products, and apps for users in the EEA, UK or Switzerland must use paid services. What the app stores and sends is listed on the `/privacy` page.

## Project structure

```
├── client/src
│   ├── pages/          Landing, AuthPage, ChatPage, LearnPage, ExercisePage, Privacy, NotFound
│   ├── components/     Logo, ConfirmDialog, Toast, AgeGate, Onboarding, SettingsDialog, ProfileFields,
│   │                   ErrorBoundary, chat/ (Sidebar, Message, QuizCard, RecapCard, Markdown, CodeBlock, Composer, Menu, EmptyState)
│   ├── context/        AuthContext
│   └── lib/            api client + SSE reader, modes, help levels and follow-ups, care-line parsing,
│                       code runner + Python Tutor links, exercise checks, Markdown export
├── client/public/runner.html   sandboxed page that runs JavaScript and Python
├── config/env.js       reads and checks environment variables and limits
├── controllers/        auth, conversations, chat (streaming, quiz), learning (recaps, exercises)
├── middleware/         requireAuth / optionalAuth (checks tokenVersion), chatLimiter, error handler
├── models/             User, Conversation, Exercise, Usage
├── routes/             /api/v1/auth, /api/v1/conversations, /api/v1/chat, /api/v1/learning
├── services/           prompt.js (every prompt, history, code tagging, leak check), gemini.js (API calls),
│                       usage.js (daily quota, token totals), learning.js (concepts across chats), legacyMigration.js
├── tests/              server tests
├── app.js              the Express app (helmet + CSP, routes, static client)
└── server.js           connects MongoDB, listens, shuts down gracefully
```

## Docs

- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md): how a chat request flows, the data model, auth, the SSE contract and every limit
- [docs/IMPROVEMENTS.md](docs/IMPROVEMENTS.md): research-backed ideas and a roadmap for what to build next
- [docs/design/](docs/design/README.md): the Terminal Amber visual design

## API

All routes are under `/api/v1`. Every route except register, login, logout, `GET /auth/me`, `/config` and `/health` needs the login cookie.

| Method | Path | Does |
|---|---|---|
| GET | `/config` | Limits the client uses: `maxMessageLength`, `dailyMessages`, modes, help levels |
| GET | `/health` | `{ ok, db, model }`; 503 when MongoDB is down |
| POST | `/auth/register` | `{ name, email, password, adult: true }`, then logs in |
| POST | `/auth/login` | `{ email, password }` |
| POST | `/auth/logout` | Clears this session |
| POST | `/auth/logout-all` | Ends every session on every device |
| GET | `/auth/me` | `{ user }`, or `{ user: null }` for visitors |
| PATCH | `/auth/me` | `{ name?, profile?, onboarded? }` |
| POST | `/auth/password` | `{ current, next }`; logs out other devices |
| POST | `/auth/confirm-age` | Records that an account made before the age gate is 18+ |
| GET | `/auth/export` | Everything stored about the account, as JSON |
| DELETE | `/auth/me` | `{ password }`. Deletes the account and its chats |
| GET | `/conversations?q=` | List chats, pinned first. `q` matches titles by substring and messages by word |
| GET | `/conversations/:id` | One chat with its messages |
| PATCH | `/conversations/:id` | `{ title?, pinned?, mode?, helpLevel? }` |
| DELETE | `/conversations/:id` | Soft-deletes one chat (purged after 30 days) |
| POST | `/conversations/:id/restore` | Undoes a delete |
| PATCH | `/conversations/:id/messages/:messageId/feedback` | `{ rating: "up" \| "down" \| null, reason? }` |
| PATCH | `/conversations/:id/messages/:messageId/quiz` | `{ picked }`: answers a quiz; returns the right answer |
| DELETE | `/conversations` | Deletes all chats, permanently |
| POST | `/chat` | `{ conversationId?, message?, mode?, helpLevel?, regenerate?, depth?, editMessageId? }`. Streams events: `meta`, `delta`, `reset`, `title`, `error`, `done` |
| POST | `/chat/quiz` | `{ conversationId, messageId }`: writes a "Check my understanding" question |
| GET | `/chat/usage` | `{ used, limit, remaining }` for today |
| GET | `/learning` | `{ concepts, recaps, exercises }` |
| POST | `/learning/recap` | `{ conversationId }`: writes (or returns) a chat's recap |
| POST | `/learning/exercises` | `{ concept, language? }`, or `{ replaces }` to swap one that failed its own checks |
| GET | `/learning/exercises/:id` | One exercise; the solution only once solved or revealed |
| PATCH | `/learning/exercises/:id` | `{ verified?, code?, passed?, revealed? }` |
| DELETE | `/learning/exercises/:id` | Deletes an exercise |
