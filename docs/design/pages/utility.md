# Utility pages

## 404 — any unknown route

File: `client/src/pages/NotFound.jsx`.

```
┌──────────────────────────────────────────┐
│                                          │
│            [>_]                           │  logo mark, 32px
│            error: no route matches        │  mono 13px, amber
│            /some/bad/path                 │  mono 13px, muted
│                                          │
│            This page doesn't exist        │  H1 mono 28px
│            The link may be old, or the    │  16px text-soft
│            address has a typo.            │
│                                          │
│            [Go to the home page]  [Open your chats]
│                                          │
└──────────────────────────────────────────┘
```

- `bg`, full height, content centred, max width 420px, left-aligned text inside the block (left-aligned reads more like a terminal message than centred text does).
- The second line shows the actual path (`useLocation().pathname`), truncated with an ellipsis past one line.
- Buttons: primary **Go to the home page** → `/`. If logged in, add secondary **Open your chats** → `/chat`.
- No big "404" number. The heading says what happened in words.
- `<main>`, one `<h1>`; the `error:` and path lines are a `<p>`, readable by screen readers.

## Full-page loading — `FullPageWait` in `App.jsx`

Shown while `AuthContext` checks the session, before `RequireAuth` or `GuestOnly` can decide.

- `bg`, full height, the logo mark (32px) centred, followed by the amber block caret blinking at 1s.
- `role="status"`, `aria-label="Loading"`.
- No text, no spinner, no progress bar: this screen is usually visible for under half a second.
- Reduced motion: the caret is shown solid, not blinking.
- If it lasts longer than 4 seconds, add a 13px `muted` line below: "Still connecting…", so a slow server doesn't look like a frozen page.

## Load error inside the app

A conversation that fails to load (bad id, deleted, network) is handled in the chat page, not here: see [chat.md → States](chat.md#states).
