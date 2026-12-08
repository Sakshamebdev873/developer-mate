# Dev Mate: a coding mentor for beginners

Dev Mate is a MERN chat app where beginner developers get patient, step-by-step coding help from Google Gemini. It explains bugs, writes commented example code, and notices when you sound stressed or stuck.

## Features

- **Streaming replies** from Gemini, shown as they're written. Stop a reply at any time, or regenerate it.
- **Four modes**, switchable per message:
  - Mentor: questions, examples, what to learn next
  - Debug: root cause, the smallest fix, how to spot it next time
  - Explain: walks through code or a concept in plain words
  - Review: kind, prioritised code review
- **Well-being check-ins**: when a message sounds frustrated or self-doubting, Dev Mate acknowledges it before the technical help.
- **Saved conversations** with Gemini-written titles. You can search, rename, pin and delete them.
- **Markdown answers** with syntax-highlighted code blocks and a copy button.
- **Accounts**: sign up, log in, log out, delete all chats, delete account.
- Chats saved by the old Cohere version move into the new format automatically the first time you log in.

## Tech stack

| Layer | Tech |
|---|---|
| Frontend | React 19, Vite, Tailwind CSS v4, React Router 7, react-markdown |
| Backend | Node.js, Express 5, Mongoose |
| AI | Google Gemini via `@google/genai` (streaming over Server-Sent Events) |
| Auth | bcrypt and an HS256 JWT (`jose`) in an httpOnly cookie, with rate-limited login |

## Getting started

```bash
npm run setup-project      # install server and client dependencies
cp .env.example .env       # then fill in the values
npm run dev                # API (nodemon) and client (Vite) together
```

Open http://localhost:5173.

### Environment variables

| Name | Required | What it's for |
|---|---|---|
| `MONGO_URL` | yes | MongoDB connection string |
| `JWT_SECRET` | yes | Long random string that signs login sessions |
| `GEMINI_API_KEY` | yes | Key from https://aistudio.google.com/apikey |
| `GEMINI_MODEL` | no | Chat model. Default: `gemini-flash-latest` |
| `GEMINI_TITLE_MODEL` | no | Model that writes chat titles. Default: `gemini-flash-lite-latest` |
| `PORT` | no | API port. Default: `5100`. The Vite proxy reads it too |
| `CLIENT_ORIGIN` | no | Allowed CORS origin. Default: `http://localhost:5173` |

`.env` is git-ignored. Never commit it.

### Production

```bash
npm run build              # builds client/dist
NODE_ENV=production npm start
```

The API serves the built client from the same origin. In production the login cookie is sent only over HTTPS.

## Project structure

```
├── client/src
│   ├── pages/          Landing, AuthPage (log in and sign up), ChatPage, NotFound
│   ├── components/     Logo, chat/ (Sidebar, Message, Markdown, CodeBlock, Composer, Menu, EmptyState)
│   ├── context/        AuthContext
│   └── lib/            api client + SSE stream reader, mode definitions
├── config/env.js       reads and checks environment variables
├── controllers/        auth, conversations, chat (streaming)
├── middleware/         requireAuth / optionalAuth, error handler
├── models/             User, Conversation
├── routes/             /api/v1/auth, /api/v1/conversations, /api/v1/chat
├── services/           gemini.js (prompts, streaming, titles), legacyMigration.js
└── server.js
```

## Docs

- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md): how a chat request flows, the data model, auth, the SSE contract and every limit
- [docs/IMPROVEMENTS.md](docs/IMPROVEMENTS.md): research-backed ideas and a roadmap for what to build next
- [docs/design/](docs/design/README.md): the Terminal Amber visual design

## API

All routes are under `/api/v1`. Every route except register, login, logout and `GET /auth/me` needs the login cookie.

| Method | Path | Does |
|---|---|---|
| POST | `/auth/register` | `{ name, email, password }`, then logs in |
| POST | `/auth/login` | `{ email, password }` |
| POST | `/auth/logout` | Clears the session |
| GET | `/auth/me` | `{ user }`, or `{ user: null }` for visitors |
| DELETE | `/auth/me` | Deletes the account and its chats |
| GET | `/conversations?q=` | List chats, pinned first. `q` searches titles and messages |
| GET | `/conversations/:id` | One chat with its messages |
| PATCH | `/conversations/:id` | `{ title?, pinned?, mode? }` |
| DELETE | `/conversations/:id` | Delete one chat |
| DELETE | `/conversations` | Delete all chats |
| POST | `/chat` | `{ conversationId?, message?, mode?, regenerate? }`. Streams events: `meta`, `delta`, `title`, `error`, `done` |
