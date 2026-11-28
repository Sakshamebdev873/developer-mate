# Dev Mate: AI mentor for beginner developers

A MERN chat app where beginners get coding help from **Dev Mate**, an AI mentor that writes well-commented code, explains problems step by step, and notices when you sound stressed or stuck and checks in with you.

## Features

- **AI mentor chat** using Cohere (`command-light` / `command`) with a mentor system prompt: code generation, debugging help and problem-solving strategies
- **Well-being check-ins**: supportive replies when a message sounds frustrated or anxious
- **Conversation memory**: each prompt includes the first message of the session plus the last 8 messages
- **Chat sessions and history** stored per user in MongoDB, shown in a sidebar
- **Code blocks** with syntax highlighting (`react-syntax-highlighter`)
- **Auth**: sign-up/login with bcrypt-hashed passwords, JWT sessions in signed cookies

## Tech stack

| Layer | Tech |
|---|---|
| Frontend | React 19, Vite, Tailwind CSS v4, React Router 7, Axios |
| Backend | Node.js, Express 5, Mongoose |
| AI | Cohere API |
| Auth | JWT, bcrypt, cookie-parser |

## Project structure

```
├── client/          React app (pages: Home, Chat, Login, SignUp)
├── controllers/     auth + chat controllers
├── models/          User model (with embedded chat sessions)
├── routes/          /auth and /chat routers
├── middleware/      cookie auth, error handler
├── utils/           prompt formatting, password + token helpers
└── server.js
```

## Getting started

```bash
npm run setup-project      # installs server + client dependencies
npm run dev                # runs the API (nodemon) and the client (Vite) together
```

Create a `.env` file in the root:

```env
PORT=5000
MONGO_URL=mongodb+srv://...
JWT_SECRET=your_secret
COHERE_API_KEY=your_cohere_key
```
