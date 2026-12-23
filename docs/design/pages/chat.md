# Chat — `/chat`, `/chat/:id`

Files: `client/src/pages/ChatPage.jsx`, `components/chat/{Sidebar,Message,Composer,EmptyState,Menu,CodeBlock,Markdown}.jsx`. Logged-in only (`RequireAuth`).

This is where people spend almost all their time. Its job is to keep the conversation readable and stay out of the way.

## Layout (desktop, ≥768px)

```
┌──────────────┬───────────────────────────────────────────────┐
│ [>_] devmate [⇤]│ Loop prints 5 five times                 [✎]  │ header 56px
│ [ + New chat  ] ├───────────────────────────────────────────────┤
│ [⌕ Search chats]│                                               │
│                │        › you                                  │
│ PINNED         │        ┌──────────────────────────────┐      │
│  Next project  │        │ been stuck for 2 hours…      │      │
│ TODAY          │        └──────────────────────────────┘      │
│ › Loop prints… │   [>_] devmate  debug                         │
│   What does a… │   Two hours on one bug is draining…  (care)   │
│ YESTERDAY      │   The cause: `var` gives the whole loop…      │
│   Review: isE… │   ┌ javascript ─────────────── Copy ┐         │
│                │   │ for (let i = 0; …)              │         │
│                │   └─────────────────────────────────┘         │
│                │   [copy] [regenerate]                         │
│                │                                               │
│                │   ┌──────────────────────────────────────┐   │
│                │   │ Paste your error message and the code… │   │ composer
│                │   │ mentor debug explain review   [↑]     │   │
│ (A) Ada        │   └──────────────────────────────────────┘   │
│     ada@…      │   Dev Mate can be wrong. Run the code…        │
└──────────────┴───────────────────────────────────────────────┘
   280px, surface          bg; content column max 46rem, centred
```

The old graph-paper background on the chat column goes away: the column is plain `bg`.

## Sidebar — `Sidebar.jsx`

- Width 280px, `surface`, right border `line`, full height, three zones: top, list (scrolls), account.

### Top
- Row: Logo (→ `/`), and on desktop an icon button "Hide sidebar" (`LuPanelLeftClose`); on mobile "Close sidebar" (`LuX`).
- **New chat**: primary button, full width, left-aligned label with `LuSquarePen`. This is the only amber fill in the sidebar.
- **Search**: search field variant, placeholder "Search chats", 8px below New chat. Results filter as you type (250ms debounce, as now).

- **What you've learned**: a 36px `text-soft` link with `LuGraduationCap`, below search. Opens `/learn`.

### List
- Groups in order: Pinned, Today, Yesterday, Previous 7 days, Older. Empty groups are hidden.
- Group label: JetBrains Mono 11px, `muted`, uppercase, letter-spacing 0.06em, padding `12px 12px 4px`.
- Item: 36px tall, IBM Plex Sans 14px, `text-soft`, single line, ellipsis, `radius`, padding `0 36px 0 12px`.
  - Hover: `raised` bg, `text`.
  - Active (current chat): `raised` bg, `text`, weight 500, and an amber `›` in mono in place of the left padding (the text doesn't shift: reserve the 12px for the marker on every row).
  - Options button (`LuEllipsis`, 28px) at the right edge: visible on hover/focus on desktop, always visible on touch. Opens the Menu: Rename, Pin to top / Unpin, Delete (danger).
  - Rename turns the row into a 36px `.field` with the title selected; Enter saves, Escape cancels, blur saves.
- Loading (first load): four skeleton bars.
- Empty: 14px `muted`, "Your chats will show up here." With a search query: "No chats match "{query}"."

### Account (bottom)
- Top border `line`, padding 8px.
- Button row: 32px circle avatar (`raised` bg, `text` initial, JetBrains Mono 700), then name (14px `text`, 500) and email (12px `muted`), both truncated.
- Opens the Menu upward: Log out; Delete all chats (danger, only if there are any); Delete account (danger).

### Collapsed (desktop)
- Width animates to 0 over 200ms; the sidebar is `inert` while hidden. The preference is saved in `localStorage` (`devmate:sidebar`), as now.
- The chat header then shows a "Show sidebar" icon button (`LuPanelLeftOpen`) on the left and keeps the "New chat" icon button on the right.

## Chat header

- 56px, `bg` (solid, no blur), bottom border `line`, padding `0 16px`.
- Left: mobile menu button (`LuMenu`, under 768px) or "Show sidebar" (desktop, collapsed only).
- Title: the conversation title or "New chat", JetBrains Mono 14px, 500, `text`, truncated. It's the page's `<h1>`.
- Right: "New chat" icon button (`LuSquarePen`): mobile always, desktop only when the sidebar is collapsed.

## Conversation column

- Scroll container: `bg`, padding `0 24px` (16px on mobile).
- Inner column: max 46rem, centred, 32px between turns, padding `32px 0`. `aria-live="polite"` as now.
- Turns use the Message component (see [components.md](../components.md#message--componentschatmessagejsx)).
- Auto-scroll: stay pinned to the bottom while streaming unless the person has scrolled up more than 80px (current behaviour). When they have scrolled up during a stream, show a small floating button above the composer: secondary, compact, `↓ Jump to latest`.

## Composer area

- Sticks to the bottom, `bg`, padding `4px 24px 20px` (12px sides and bottom on mobile), inner max 46rem.
- Composer spec in [components.md](../components.md#composer--componentschatcomposerjsx).
- Disclaimer under it: 12px `muted`, centred.
- Enter sends, Shift+Enter adds a line, as now. Show this once as the textarea's `title`, not as on-screen text.

## Empty state — `/chat` with no messages (`EmptyState.jsx`)

```
   What are you working on, Ada?                      H1 mono 28–36px
   Ask a question, paste an error, or try one of these.   text-soft

   ┌ 01 mentor ─────────────┐ ┌ 02 debug ──────────────┐
   │ I know basic JavaScript…│ │ My Python script says… │
   └────────────────────────┘ └────────────────────────┘
   ┌ 03 explain ────────────┐ ┌ 04 review ─────────────┐
   │ Explain what async…    │ │ Review this function:… │
   └────────────────────────┘ └────────────────────────┘
```

- Vertically centred in the column, max 46rem.
- Starter buttons: 2×2 grid (1 column under 640px), 10px gap. Each is a `<button>`: `surface`, 1px `line`, `radius-lg`, padding `14px 16px`, left-aligned. Top line mono 12px: number and mode in `amber`. Below: the starter (15px `text-soft`, clamped to 2 lines). Hover: border `line-strong`, bg `raised`.
- Picking one sets the mode and fills the composer (doesn't send), as now.
- Since the H1 lives here, the header title for an empty chat ("New chat") becomes a `<p>` while the empty state is showing.

## States

| State | What shows |
|---|---|
| Loading a conversation | Conversation skeleton (see components). Header title shows the sidebar's title if known, else "Loading…". |
| Load error (bad id, deleted, network) | Centred in the column, max 28rem: mono 13px `alert` line `error: couldn't open this chat`, then the message from `errorMessage(err)` in 16px `text`, then a secondary button **Start a new chat**. The composer is hidden. |
| Waiting for the first token | Dev Mate header + `thinking` with the amber caret. |
| Streaming | Answer renders as it arrives; caret at the end; Send becomes Stop; mode switch stays usable for the next message. |
| Stopped with no text | 14px `muted`: "You stopped this reply before Dev Mate started writing." |
| Stopped mid-reply | The partial reply, then 14px `muted`: "Stopped before the reply finished." Actions row shows. |
| Send failed | Inline alert under the last turn with the error and, when the last turn is the user's, a ghost **Try again** (`LuRotateCcw`). In the empty state, the alert sits directly above the composer. |
| Message too long | Character counter turns `alert`; Send disabled. |
| Rate-limited | Same inline alert; the server message should say when they can try again. |
| Deleting a chat or account | Confirmation dialog (see components; replaces `window.confirm`). Deleting the open chat returns to `/chat`. |

## Mobile (<768px)

- The sidebar becomes a drawer: 85% width, max 304px, sliding in from the left over a `rgba(0,0,0,0.6)` scrim; `role="dialog"`, `aria-modal="true"`, `aria-label="Your chats"`. Tapping the scrim, the X, or a chat closes it. Focus moves into the drawer on open and back to the menu button on close; Escape closes it.
- Header shows the menu button, the title, and New chat.
- User turns go to 90% max width; code blocks scroll sideways; the mode switch scrolls sideways inside the composer.
- Composer stays above the on-screen keyboard (`100dvh` layout, as now).

## Keyboard

| Key | Action |
|---|---|
| Enter / Shift+Enter | Send / new line (composer) |
| Escape | Close menu or drawer; while streaming with the composer focused, stop the reply |
| Ctrl/⌘ + K | Focus chat search (new) |
| Ctrl/⌘ + Shift + O | New chat (new) |

## Accessibility

- Landmarks: sidebar `<aside>` with `<nav aria-label="Your chats">`, `<main>` for the conversation.
- Every icon button has `aria-label` + `title`.
- The mode switch is a `radiogroup` with `role="radio"` and `aria-checked` (current); add arrow-key movement between options.
- Streaming answers sit in an `aria-busy` article inside the polite live region.
- Contrast: all sidebar text is `text-soft` or brighter except group labels and the email (`muted`, 6.1:1 on `surface`).
