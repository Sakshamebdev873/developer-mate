# Bug and gap report

*24 December 2026. From a read of the server, the client and the code runner, plus a browser run against a fake Gemini. Feature ideas are in [IMPROVEMENTS.md](IMPROVEMENTS.md); this is only about what was broken or missing.*

"Test" means an automated test failed before the fix and passes now. "Browser" means it was checked in the running app.

## Fixed: bugs

| # | Severity | What went wrong | Cause and fix | Checked by |
|---|---|---|---|---|
| 1 | High | A short database error logged people out: `/auth/me` cleared their cookie, and other routes said "Your session expired". | `requireAuth.js` caught database errors together with bad tokens. Only token errors count now; the rest is a 500. | Test |
| 2 | High | Regenerating a reply deleted the old one for good if Gemini failed or you pressed Stop early. | The old reply was dropped before the new one existed. It's put back if nothing arrives. | Test, browser |
| 3 | High | The first messages of a day, sent at the same moment, could fail with "You've used today's messages". | Two requests raced to create the day's usage record, and the loser looked like "limit reached". It tries once more (`usage.js`). | Test |
| 4 | High | JavaScript output after several `await`s was lost, and a failing async function showed "(no output)". | The runner ended before promise callbacks ran, and ignored unhandled rejections (`runner.html`). | Test, browser |
| 5 | Medium | `console.log(["1","2","3"].map(parseInt))` printed `[1,null,null]`; `undefined` fields vanished; an object used twice printed `[Circular]`; `console.group`, `count` and others crashed. | Values were printed as JSON. The runner now prints them like a console. | Test, browser |
| 6 | Medium | Python's `print("a", end="")` showed nothing, and the `a` appeared in the **next** run. | Pyodide's "batched" output holds back an unfinished line. Output is now written directly and flushed. | Browser |
| 7 | Medium | Importing a package such as numpy could hit the 15-second limit and blame "a loop that never ends". | The download counted as running time. It now happens before the clock starts. | Browser (order of events only) |
| 8 | Medium | A page crash showed React Router's raw "Unexpected Application Error!" screen. | The router catches page errors before the app's `ErrorBoundary`. It now has an `errorElement`. | Browser |
| 9 | Medium | If a regenerate was refused (rate limit, offline), the reply vanished from the screen until a reload. | The screen wasn't restored. It now goes back to how it was. | Code review only |
| 10 | Medium | After Stop on a new chat, the next message could get "still answering", because the chat stayed locked until the title was written. | The reply is saved and the lock cleared first; the title comes after. | Test |
| 11 | Medium | Renaming a chat during its first reply was overwritten by the generated title. | The title is only saved if it hasn't changed. | Test |
| 12 | Medium | With the port in use, the server printed "Dev Mate API on http://…" and kept running without serving. | Express 5 passes listen errors to the same callback. It now prints the error and exits. | Two servers on one port |
| 13 | Low | Signing up twice at once (a double click) gave a 500. | Now a 409 with the usual message. | Test |
| 14 | Low | Fast typing in chat search could show results for an older search. | Late answers are ignored. | Code review only |
| 15 | Low | "Ask Dev Mate" on a long exercise cut the message at 4,000 characters, losing the question. | It now allows the full message length. | Code review only |
| 16 | Low | "Messages left" didn't change after "Check my understanding". | The server now sends the number. | Test (server) |
| 17 | Low | Inline code written as ` ```x``` ` made the rest of the message count as code. | It no longer opens a block (`prompt.js`). | Test |
| 18 | Low | A connection lost mid-reply left the reply looking complete, or showed "Failed to fetch". | The client checks that the reply finished and explains what happened. | Test |

## Fixed: gaps

| # | Gap | Now | Checked by |
|---|---|---|---|
| 19 | Vulnerable packages: 15 production findings on the server (5 critical), 12 in the client (1 critical). One MongoDB driver bug could expose other users' database replies after a timeout. | Server: none. Client: 3 moderate (see below). **Mongoose 8 → 9 and bcrypt 5 → 6 are major updates.** | `npm audit`, all tests |
| 20 | The server would run in production with the public example `JWT_SECRET`, which lets anyone sign a login. | It refuses to start, and warns about secrets under 32 characters. | Test |
| 21 | Failed Gemini calls used up a daily message. | It's given back for replies, quizzes, recaps and exercises. Refusals still count. | Test |
| 22 | A reply cut off at the token limit looked finished. | It's marked "Stopped before the reply finished." | Test |
| 23 | Titles, quizzes, recaps and exercises had no time limit. | 15 seconds for titles, 90 for the rest. | Test |
| 24 | An expired session left the app open with every click failing. | It goes to the login page. | Browser |
| 25 | bcrypt silently ignores a password after 72 bytes. | Longer new passwords are refused. Existing ones still work. | Test |
| 26 | Chat ids from a request body could be database operators (limited to your own chats). | They're always treated as text. | Test |
| 27 | An account deleted mid-reply could leave a usage record behind. | It's no longer recreated. | Test |

## Still open

| Gap | Why it isn't done |
|---|---|
| **No password reset or email verification.** Someone who forgets their password loses the account. The biggest gap before a public launch. | Needs an email provider. |
| 3 moderate advisories in `react-syntax-highlighter` (old PrismJS). | Needs a major update that can change how code looks. |
| Rate limits are kept in memory, so they reset on restart and aren't shared between servers. | Fine for one server; needs a shared store for more. |
| Sign-up reveals whether an email has an account (login doesn't say so). | Needs email verification to fix properly. |
| If an edited message is refused, the original comes back but the edit is lost. | Needs a design choice. |
| If the server is down when the app opens, people see the logged-out view. If logout fails offline, the cookie stays. | Needs a "can't connect" screen. |
| After a session expires, logging in opens a new chat, not the page they were on. | Small follow-up. |
| No component or browser tests, so `ChatPage` is only checked by hand. | Needs a test setup such as Playwright. |
| No error tracking or structured logs. | Needs a service choice. |
