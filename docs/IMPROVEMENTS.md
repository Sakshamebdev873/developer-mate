# What would make Dev Mate better

*Research notes, 8 December 2026. Based on a full read of the codebase (see [ARCHITECTURE.md](ARCHITECTURE.md)), research on how AI tutors affect beginner programmers, and what comparable products ship.*

## Status (8 December 2026)

This doc and the follow-up research report (`reports/Dev Mate new feature ideas.md`) have been worked through in one batch. What's built, and what's still open:

| Done | Where |
|---|---|
| §1.1 `[care]` rendering, §1.7 in-app dialogs, §1.8 design revamp | earlier |
| §1.3 session revocation (`tokenVersion`), log out everywhere, bcrypt 12 with rehash on login | `middleware/requireAuth.js`, `utils/auth.js` |
| §1.4 Content-Security-Policy (plus a separate one for the code runner) | `app.js` |
| §1.5 two-tab collisions: per-chat `replyingSince` lock | `controllers/chatController.js` |
| §1.6 limits defined once, served from `GET /config` | `config/env.js`, `app.js` |
| §1.7 soft delete with an Undo toast; TTL purge after 30 days | `conversationController.js`, `components/Toast.jsx` |
| §3.1 hint ladder (Nudge / Hint / Fill the gap / Show me) with "bigger hint" and server-side leak enforcement (§4.5) | `services/prompt.js`, `chatController.js` |
| §3.1 check my understanding (structured-output quiz), explain it back, learner profile + onboarding | `services/gemini.js`, `QuizCard.jsx`, `Onboarding.jsx` |
| §3.2 run JavaScript and Python (Pyodide) in a sandboxed iframe + worker, "Debug this"; smart paste (suggests Debug mode) | `lib/runner.js`, `public/runner.html`, `Composer.jsx` |
| §3.3 edit and resend, follow-up chips, Simpler / More detail, reply feedback, export (chat as Markdown, account as JSON), `/` shortcut | `Message.jsx`, `ChatPage.jsx` |
| §3.4 long-session break suggestion, crisis safety net | `services/prompt.js` |
| §3.5 change name and password, password required to delete the account | `authController.js`, `SettingsDialog.jsx` |
| §4.1 tests (Vitest, Supertest, mongodb-memory-server, fake Gemini) and GitHub Actions CI | `tests/`, `client/src/lib/__tests__/`, `.github/workflows/ci.yml` |
| §4.2 token usage per reply, daily quota per learner ("N left today"), global daily token cap | `services/usage.js`, `models/Usage.js` |
| §4.3 history trimmed by a token budget, not a message count | `services/prompt.js` |
| §4.4 text-index search (titles still match by substring) | `conversationController.js` |
| §4.6 health checks MongoDB, graceful shutdown, Dockerfile, privacy page | `app.js`, `server.js`, `Dockerfile`, `pages/Privacy.jsx` |
| §4.7 error boundaries, one "Dev Mate replied" announcement instead of a chat-wide live region | `ErrorBoundary.jsx`, `ChatPage.jsx` |
| Report: `<learner_code>` tagging, `maxOutputTokens`, per-mode thinking levels and thought-token logging, subgoal labels, `TODO(you)` rung with highlighting, Python Tutor "Visualize", explain in my language, deep links (`/chat?mode=&help=&prompt=`), `nofollow` on links | `services/prompt.js`, `services/gemini.js`, `CodeBlock.jsx` |
| §3.1 chat recaps, concept tracker (`/learn`), practice exercises verified in the browser (23 December 2026) | `services/learning.js`, `learningController.js`, `lib/practice.js`, `LearnPage.jsx`, `ExercisePage.jsx` |

Still open, mostly because they need an outside service or a bigger design decision: password reset and email verification (an email provider), GitHub/Google sign-in, try without an account, classroom mode, screenshot upload (storage), share links, spaced review, Parsons puzzles, the trace-it card, EiPE drills, the error-card library, summarising old turns, moving messages to their own collection and resumable streams, the eval set and LLM tracing (Langfuse), structured logging and Sentry, URL-context doc citations, embeddings, function calling, voice and TTS, and the Interactions API decision. The paid Gemini tier is a billing setting, not code.

## Summary

Dev Mate already does the basics well: streaming replies, four modes, saved chats, careful error messages, and a kind persona. The biggest opportunity is not more chat features. It is the thing the research keeps finding: **beginners who copy answers from an AI learn less, and beginners who stay engaged learn as much or more.** Every serious competitor (CS50's Duck, Khanmigo, Codecademy) is built around that. Dev Mate's prompt says "teach, don't just answer", but nothing in the product helps the learner do the thinking.

So the recommendations, in order:

1. **Fix what's broken or missing today** (§1). One feature, the well-being highlight, doesn't work.
2. **Make it a tutor, not an answer machine** (§2–3): learner-controlled hints, check-your-understanding, a learner profile, and a record of what they've learned.
3. **Let learners run code** (§3.2), so "run the code before you rely on it" is one click away.
4. **Harden the platform** (§4): tests, usage and cost control, context management, prompt evals.

A short roadmap is at the end (§5).

---

## 1. Fix first: bugs and gaps found in the code

| # | Problem | Where | Why it matters | Fix |
|---|---|---|---|---|
| 1.1 | **The `[care]` tag is never handled.** The prompt tells Gemini "the app removes the tag and highlights the paragraph", but no client code strips it. Learners who say they're stressed see a literal `[care]` at the start of the reply. The `.care-line` CSS class exists and is unused. | `services/gemini.js:22`, `client/src/components/chat/Markdown.jsx`, `client/src/index.css:195` | This is the feature the landing page advertises, and it currently looks like a glitch at the moment a learner is most fragile. | In `Message.jsx`, if `content` starts with `[care] `, split off the first paragraph, strip the tag, and render it in `.care-line`. Hide a half-streamed `[car` prefix while streaming. Add a unit test. |
| 1.2 | **No automated tests and no CI.** Neither `package.json` has a test script. | repo root, `client/` | The chat controller has many branches (new, regenerate, stop, Gemini error, empty reply). These are exactly what breaks silently. | See §4.1. |
| 1.3 | **Logout doesn't end a session.** `requireAuth` only verifies the JWT, so a copied cookie works for up to 7 days after logout or account deletion; a deleted user's token can still create conversations. | `middleware/requireAuth.js:9`, `utils/auth.js` | Low risk today, but it blocks "log out everywhere" and password changes. | Add `tokenVersion` to `User`, put it in the JWT, and compare it in `requireAuth` (one indexed read). Bump it on logout-everywhere, password change and delete. |
| 1.4 | **Content-Security-Policy is off.** | `server.js:20` | The app renders model-written Markdown with links. react-markdown is safe by default, but CSP is cheap defence in depth. | Turn CSP on with `default-src 'self'`, plus the Google Fonts hosts and `connect-src 'self'`. |
| 1.5 | **Two tabs on one chat can collide.** Both requests load the conversation, push, and `save()`. Regenerate uses `pop()`, which makes Mongoose rewrite the whole array, so one tab's message can be lost, or the second save can fail with a version error after the stream has started (the client then never gets `done`). | `controllers/chatController.js:49,103` | Rare, but confusing when it happens. | Use `findOneAndUpdate` with `$push` for appends, and a per-conversation "reply in progress" flag that rejects a second concurrent send with a clear message. |
| 1.6 | **The 12,000-character limit is defined twice.** | `chatController.js` `MAX_MESSAGE_LENGTH`, `Composer.jsx:5` | They'll drift. | Return limits from `GET /health` (or a `/config` route) and read them in the client. |
| 1.7 | **Native `alert()` and `confirm()` dialogs.** | `ChatPage.jsx` (rename, pin, delete, delete all, delete account) | They clash with the design, can't be styled for the Terminal Amber theme, and "delete" can't be undone. | An in-app confirm dialog and toasts; for single-chat delete, an "Undo" toast backed by a soft delete (`deletedAt`, purged after 30 days). |
| 1.8 | **The design revamp is half done.** `docs/design` describes Terminal Amber and says to remove `.graph-paper`, but `ChatPage` and `App.jsx` still use it. | `docs/design/README.md` build order | Mixed visual language. | Finish the build order in `docs/design/README.md`. |

---

## 2. What the research says, and what it means for Dev Mate

**AI help can widen the gap between strong and weak beginners.** Prather et al. (ICER 2024) watched novices solve problems with AI tools. Students with good metacognition (the habit of checking their own understanding) used the AI well; those without it were often led further astray while feeling they were making progress. Their recommendation is to scaffold how novices use AI, not just give access. [1]

**Both over-reliance and under-use hurt.** A controlled study of 24 undergraduates found weaker knowledge gains both for students who leaned on ChatGPT for everything and for those who barely used it. The authors conclude students need explicit guidance on *how* to learn with AI. [2] A 2025 systematic review of 224 papers found the most common harms are to cognition, metacognition and assessment. [3]

**Engagement is the variable that matters.** A randomized study of developers learning a new library found AI help raised productivity but could cost learning, except for interaction patterns that kept people cognitively engaged, which preserved it. [4]

**Prompt-only guardrails leak.** CS50's Duck is told not to reply with blocks of code, and David Malan reports it still does up to a quarter of the time. [5][6] The CS50 team attributes this to "instruction dilution" in long prompts. [7]

**But guardrails that feel like roadblocks backfire.** A randomized trial with 132 students found that when an AI TA felt overly restrictive or ignored the student's progress, students went around it to general-purpose chatbots. Guardrailed tools are not automatically better for learning. [8]

**What competitors do.** Khanmigo gives layered hints that get progressively stronger. [9] Codecademy's assistant sees the current lesson, instructions and the learner's code, and its engineers worked to avoid handing out answers. [10][11] CS50's Duck runs at about $1.50 per student per year across roughly 211,000 students, which shows the cost of doing this at scale is manageable. [7]

### What this means for Dev Mate

1. **Let the learner choose how much help they get, and make "less help" feel good, not punitive.** Forced Socratic mode drives people to ChatGPT; a learner-controlled hint ladder doesn't.
2. **Build in moments that make learners think**: predicting output, explaining back, a one-question check after a fix. These are the engaged patterns that preserve learning.
3. **Don't trust the prompt alone to enforce "hint only".** Check it in code and measure it with evals.
4. **Context beats generic answers.** Knowing the learner's level, language and goal (and their code, when they share it) is what makes Codecademy's assistant feel personal.

---

## 3. Feature ideas

Effort: **S** = a day or two, **M** = about a week, **L** = several weeks. Impact is my judgment for a beginner audience.

### 3.1 Learning features (the differentiator)

| Feature | What it does | Effort | Impact |
|---|---|---|---|
| **Hint ladder** | A "How much help?" control next to the mode switch: *Nudge* → *Hint* → *Show me how* → *Full solution*. Each reply in Debug mode has a "Give me a bigger hint" button that steps up one level. The level goes into the system prompt, and the server checks replies at the lower levels for large code blocks (see §4.5). The learner can always step up, so it never feels like a wall. | M | Very high |
| **Check my understanding** | After a Debug or Explain answer, a button that asks one short question about it ("What would `nums[len(nums)]` do?"). Uses structured output (JSON schema) for question, choices, answer and explanation, and renders a small quiz card. | M | High |
| **Explain it back** | "Let me explain it" button: the learner writes their explanation; Dev Mate says what's right and gently corrects what's missing. Self-explanation is one of the best-evidenced learning techniques. | S | High |
| **Predict, then run** | When an answer contains a short runnable snippet, ask "What do you think this prints?" before revealing output. Pairs with §3.2. | M | Medium |
| **Learner profile** | On first login, three quick questions: languages, level (never coded / some / comfortable), goal (school, job, hobby project). Editable in settings. Added to the system prompt so answers start at the right level. | S | High |
| **"What you learned" recap** | At the end of a chat (or on demand), a short Gemini-written summary: the concept, the mistake, the fix, one thing to practise. Stored on the conversation and shown in a "Learned" tab in the sidebar. | M | High |
| **Concept tracker** | Tag each conversation with 1–3 concepts (structured output: `["list indexing", "off-by-one"]`). A simple page shows what the learner has worked on and how often a concept comes back. Recurring concepts suggest a short practice exercise. | M | Medium |
| **Practice exercises** | "Give me a similar problem" generates a small exercise on the same concept, at the learner's level, with a hidden solution and hints. | M | High |
| **Spaced review** | Turn recaps into 2–3 flashcards; show due cards on the empty state. | L | Medium |

### 3.2 Working with code

| Feature | What it does | Effort | Impact |
|---|---|---|---|
| **Run code in the browser** | A "Run" button on JavaScript and Python code blocks. JavaScript runs in a sandboxed `iframe` (`sandbox="allow-scripts"`, no same-origin); Python runs in Pyodide in a Web Worker. Output and errors appear under the block, and an error has a "Debug this" button that sends it back with the code. No server cost, no security exposure on your API. | M | Very high |
| **Gemini code execution** | For Python, the Gemini API can write and run code itself and iterate on the result. [12] Useful for "check this answer" in the background, so Dev Mate verifies examples before showing them. Python only. | M | Medium |
| **Error screenshot upload** | Beginners often can't copy errors from their IDE or terminal. Gemini is multimodal, so accept an image (paste or drop), send it as an inline part, and store a thumbnail reference. Needs an upload size cap and storage (e.g. S3 or GridFS). | M | High |
| **Smart paste** | When pasted text looks like a stack trace or error, suggest switching to Debug mode, and wrap pasted code in a fenced block with the detected language. | S | Medium |
| **Code-aware composer** | A "Code" tab in the composer with a small editor (CodeMirror 6) and a language picker, so the learner sends message + code + error as separate labelled parts. Gives the model cleaner input. | M | Medium |
| **Diff view in Review mode** | Ask Review mode for "original" and "improved" blocks, and render them as a side-by-side diff so beginners see exactly what changed. | M | Medium |
| **Import a file or a GitHub gist** | Attach a `.py`/`.js` file or paste a gist URL; the server fetches and attaches it. | S | Low–medium |

### 3.3 Chat experience

| Feature | What it does | Effort | Impact |
|---|---|---|---|
| **Edit and resend** | Edit a past user message; drop everything after it and regenerate. The most-requested chat feature in general-purpose assistants. | S | High |
| **Follow-up chips** | After each reply, 2–3 tappable next questions ("Why does this happen?", "Show an example", "Give me a harder one"). Generated cheaply with the title model, or fixed per mode. Helps beginners who don't know what to ask. | S | High |
| **"Simpler" / "More detail"** | Buttons on each reply that regenerate it at a different depth. | S | Medium |
| **Reply feedback** | Thumbs up/down with an optional reason ("too long", "wrong", "gave away the answer"). Stored per message. This becomes your eval data (§4.5). | S | High (for you) |
| **Share a chat** | Read-only public link with a random token, opt-in per chat, revocable. Learners share with teachers and friends; it also markets the product. | M | Medium |
| **Export** | Download a chat as Markdown. Plus a full-account data export (JSON) in settings. | S | Medium |
| **Keyboard shortcuts** | `Ctrl+K` search, `Ctrl+Shift+O` new chat, `Esc` stop, `/` focus composer, with a `?` help sheet. | S | Low |
| **Folders or tags** | Group chats by course or project. | M | Low |

### 3.4 Well-being (already a strength; make it real)

- **Render `[care]` properly** (§1.1). It's the headline feature.
- **Notice long sessions.** If someone has been in Debug mode on the same chat for 45+ minutes with many short messages, the server can add a line to the system prompt suggesting a break or a different approach. No pop-ups, no guilt.
- **Avoid streaks and guilt mechanics.** For anxious beginners, a broken streak is a reason to quit. Show "concepts learned" (§3.1) instead.
- **Crisis safety net.** If a message signals self-harm rather than coding stress, reply with care and crisis resources instead of continuing as a coding tutor. Add this to `BASE_PERSONA` and test it.

### 3.5 Accounts and growth

| Feature | Effort | Notes |
|---|---|---|
| **Password reset by email** | M | Today a forgotten password means a lost account. Needs an email provider (Resend, Postmark, SES) and single-use, hashed, 30-minute tokens. |
| **Sign in with GitHub / Google** | M | Most beginners already have one. Fewer forgotten passwords. |
| **Change name, email, password** | S | Currently impossible. Bump `tokenVersion` on password change (§1.3). |
| **Email verification** | S | Needed before public launch, to stop throwaway accounts burning Gemini quota. |
| **Try without an account** | M | 3 free messages on the landing page, not saved. Shows value before asking for sign-up. Needs an IP + fingerprint rate limit. |
| **Classroom mode** | L | A teacher creates a class, sets the default help level (e.g. no full solutions during an assignment), and sees anonymised concept trends. This is how CS50's Duck and Khanmigo reach students. |

---

## 4. Platform and engineering

### 4.1 Tests and CI (do this before adding features)

- **Server:** Vitest + Supertest + `mongodb-memory-server`. Mock `services/gemini.js` with a fake async generator. Cover: register/login/me/logout, ownership checks on every conversation route, chat new/continue/regenerate/stop/Gemini error/empty reply, the SSE event order, rate limits, legacy migration.
- **Client:** Vitest + Testing Library for `streamChat` parsing (split chunks, multi-line `data:`), `Message` (`[care]`, stopped states), and `Composer` (Enter vs Shift+Enter, length limit).
- **End to end:** one Playwright test that signs up, sends a message against a stubbed Gemini, stops a reply and regenerates.
- **CI:** GitHub Actions running lint, tests and `npm run build` on every push.

### 4.2 Cost and usage control

- **Record usage.** Gemini responses include token counts (`usageMetadata`). Save prompt and output tokens per message. This tells you what a learner costs per month.
- **Daily quota per user**, not just 15 per minute (which allows ~21,000 a day). For example 100 messages or N tokens a day, shown in the UI ("23 left today") with a friendly message at the limit.
- **Global circuit breaker:** a daily spend cap in config that turns off new chats when hit, rather than an unbounded bill.

### 4.3 Context management

- **Trim by tokens, not message count.** `HISTORY_LIMIT = 30` with 12,000-character messages can mean ~90k input tokens per request. Use a token budget instead (`countTokens`, or a 4-characters-per-token estimate).
- **Summarise old turns.** When a chat exceeds the budget, have the title model write a running summary of older messages, store it on the conversation, and send `summary + recent messages`. Long debugging sessions keep their context without the cost.
- **Context caching** stores precomputed input tokens for reuse. [13] It only pays off for large shared context (for example a course syllabus or docs for a classroom), not the short persona, so revisit it with Classroom mode.

### 4.4 Data model and search

- **Move messages to their own collection** (`Message { conversation, user, role, content, mode, stopped, tokens, feedback, createdAt }`) before chats get long. It removes the 16 MB limit, makes edit/branch/feedback simple, and fixes the concurrency issue in §1.5.
- **Real search.** The current case-insensitive regex over `messages.content` scans every message the user has. Use a MongoDB text index (or Atlas Search on Atlas) and show matching snippets in the sidebar.
- **Soft delete** with `deletedAt` for undo (§1.7).

### 4.5 Prompt quality and evals

The prompts are the product, and today nothing checks them.

- **A small eval set.** 40–60 realistic beginner messages across the four modes (real errors, stressed messages, vague questions, a crisis message, prompt-injection attempts). Run them against the current prompt and model and score with a rubric: correct, right level, asked a clarifying question when it should, used `[care]` only when warranted, **did not give a full solution when the help level said not to**. An LLM judge plus spot checks is enough to start.
- **Run evals in CI** when `services/gemini.js` changes, and before changing `GEMINI_MODEL`.
- **Enforce help levels in code.** At *Nudge* and *Hint* levels, if the finished reply contains a code block longer than a few lines, regenerate once with a stricter reminder. CS50's experience is that the prompt alone leaks about 25% of the time. [5]
- **Feed back real data.** Thumbs-down reasons (§3.3) become new eval cases.
- **Keep the system prompt short.** CS50 attributes leaks to instruction dilution. [7] Prefer short per-mode prompts over one long one.

### 4.6 Security and operations

- Session revocation (`tokenVersion`) and CSP: §1.3, §1.4.
- bcrypt cost 10 → 12 (`utils/auth.js:8`), rehashing on next login.
- Require the password (or a typed "delete") to delete an account.
- **Structured logging** (pino) with a request id, and error tracking (Sentry) on server and client. Today a failed stream only goes to `console.error`.
- `GET /health` should also check the MongoDB connection.
- **Graceful shutdown:** on `SIGTERM`, stop accepting connections and let open streams finish, so deploys don't cut replies off.
- A `Dockerfile` and a short deploy guide (Render, Railway or Fly.io with MongoDB Atlas).
- Privacy page: what's stored, that messages are sent to Google's Gemini API, and how to delete it all.

### 4.7 Accessibility and front end

- Announce streamed replies politely: `aria-live` on the whole list re-reads too much. Announce "Dev Mate replied" once on `done` instead.
- Focus management when the mobile drawer opens and closes, and `Esc` to close it.
- Respect `prefers-reduced-motion` for the caret (partly done in `index.css`).
- Add an error boundary so a rendering error in one message doesn't blank the app.
- Consider a PWA manifest so learners can install it.

---

## 5. Roadmap

| When | Work | Why first |
|---|---|---|
| **Now** (1–2 weeks) | Fix `[care]` (1.1). Tests + CI (4.1). CSP, `tokenVersion` (1.3–1.4). Per-user daily quota and token logging (4.2). Edit and resend, follow-up chips (3.3). | Fixes a visible bug, protects you from cost surprises, and gives a safety net for everything after. |
| **Next** (3–6 weeks) | Hint ladder with enforcement (3.1, 4.5). Learner profile. Run JS/Python in the browser (3.2). Check my understanding. Reply feedback. Password reset + GitHub sign-in (3.5). Eval set (4.5). Messages collection (4.4). | This is the move from "chatbot" to "tutor", and the research says it's what makes the difference. |
| **Later** | Recaps and concept tracker, practice exercises, screenshot upload, share links, token-based context with summaries, classroom mode, spaced review. | Builds on the profile, evals and data model from the previous step. |

### How to tell if it's working

- **Learning:** share of Debug chats where the learner answers the check-your-understanding question correctly; how often the same concept comes back within two weeks (should fall).
- **Help level:** share of chats that end at *Nudge*/*Hint* without escalating to *Full solution*.
- **Quality:** thumbs-up rate, eval pass rate, rate of full solutions leaked at low help levels (target well under CS50's ~25%).
- **Retention:** learners active in week 4 after sign-up.
- **Cost:** tokens and dollars per active learner per month.

---

## Sources

1. Prather et al., *The Widening Gap: The Benefits and Harms of Generative AI for Novice Programmers*, ICER 2024. https://arxiv.org/abs/2405.17739
2. Chen et al., beginner vs. intermediate ChatGPT study, AIWARE 2025. https://arxiv.org/abs/2511.13271
3. *Beyond the Benefits: A Systematic Review of the Harms and Consequences of Generative AI in Computing Education*, 2025. https://arxiv.org/pdf/2510.04443
4. Randomized study of AI assistance and skill formation with a new library. https://www.arxiv.org/pdf/2601.20245
5. Harvard Gazette, *Taming the duck, for starters*, September 2026. https://news.harvard.edu/gazette/story/2026/09/taming-the-duck-for-starters/
6. Liu, Malan et al., CS50 Duck paper. https://cs.harvard.edu/malan/publications/fp0627-liu.pdf
7. Liu, Malan et al., CS50 Duck paper (later). https://cs.harvard.edu/malan/publications/V1fp0567-liu.pdf
8. *Guardrails or Roadblocks? Effects of Pedagogical Style and Context Awareness in AI Teaching Assistants for Programming*. https://arxiv.org/pdf/2609.29995
9. Khan Academy, *8 Reasons Every Parent Should Consider AI Tutor Khanmigo*. https://blog.khanacademy.org/?p=14335
10. Codecademy Help, *AI Features available on Codecademy*. https://help.codecademy.com/hc/en-us/articles/23400751016859-AI-Features-available-on-Codecademy
11. Codecademy, *Behind the build: AI Learning Assistant*. https://www.codecademy.com/resources/blog/behind-the-build-ai-learning-assistant
12. Google, Gemini API code execution. https://ai.google.dev/gemini-api/docs/generate-content/code-execution
13. Google, Gemini API context caching. https://ai.google.dev/api/caching
14. Google, Gemini API structured outputs. https://ai.google.dev/gemini-api/docs/structured-output

Vendor pages (9–11) describe products in their own words. The CS50 figures come from the CS50 team's own papers and interviews. Several studies are small, so treat their findings as direction rather than settled fact.
