# Components

Specs for the shared pieces. Token names are from [foundations.md](foundations.md). Current file locations are listed so each spec maps to code.

## Logo — `components/Logo.jsx`

- Mark: the characters `>_` in JetBrains Mono 700, `on-amber` text on an `amber` block, `radius-sm`, padding `2px 7px`.
- Wordmark: `devmate`, JetBrains Mono 700, 17px, `text`, 10px gap after the mark.
- `withName={false}` renders the mark alone (used in message headers at 20px tall, and on the 404 and loading screens at 32px).
- In body copy and page titles the product is still written **Dev Mate**.

## Buttons — `.btn`, `.btn-primary`, `.btn-secondary`, `.btn-ghost`, `.btn-danger`

All buttons: JetBrains Mono 14px, weight 500 (primary 700), `radius`, min height 44px (36px for compact toolbar buttons), padding `12px 18px`, gap 8px between icon and label, `120ms` colour transition, `opacity: 0.5` and `not-allowed` cursor when disabled.

| Variant | Rest | Hover | Use |
|---|---|---|---|
| Primary | `amber` bg, `on-amber` text | `amber-deep` bg | One per view: Sign up, Log in, Create account, New chat, Send |
| Secondary | transparent, 1px `line-strong` border, `text` | `raised` bg | "I have an account", "Start a new chat" |
| Ghost | transparent, `muted` text | `raised` bg, `text` | Nav links, "Try again" |
| Danger | transparent, `alert` text | `alert-soft` bg | Destructive actions in menus and confirmations |

Labels are plain sentence case ("Create a free account"). The landing page may prefix the hero button with `$ `; nowhere else.

## Icon button — `.icon-btn`

36×36px (44×44 on touch layouts via padding), `radius`, `muted` icon, hover `raised` bg + `text` icon. Always has `aria-label` and a matching `title`.

## Text field — `.field`

- Height 44px, `surface` bg, 1px `line-strong` border, `radius`, padding `0 14px`, IBM Plex Sans 15px, `text`.
- Placeholder: `muted`.
- Focus: border `amber`, no glow; the focus ring comes from `:focus-visible`.
- Error: border `alert`, message below in 13px `alert`, linked with `aria-describedby`.
- Label above: JetBrains Mono 12px, `muted`, lowercase is fine (`email`, `password`), 6px gap.
- Search variant (sidebar): 36px tall, search icon inset left at 12px, `padding-left: 36px`.

## Mode switch — inside `Composer.jsx`; also on the landing page

A `radiogroup` of four mono tabs: `mentor`, `debug`, `explain`, `review`.

- Each: JetBrains Mono 13px, lowercase label, Lucide icon at 14px, padding `8px 10px`, min height 36px.
- Rest: `muted` text. Hover: `raised` bg, `text`.
- Checked: `raised` bg, `text`, and a 2px `amber` underline (inset box-shadow `inset 0 -2px 0 #F2A93B`). Don't fill it with amber; the Send button owns amber in the composer.
- The `hint` stays as `title` and should also appear as a 12px `muted` line above the textarea when the mode changes ("Paste the error and the code").

## Message — `components/chat/Message.jsx`

### User turn
- Full-width row, right-aligned block, max 85% width.
- `raised` bg, `radius-lg`, padding `12px 16px`, IBM Plex Sans 15.5px, `text`, `white-space: pre-wrap`.
- Prefixed above with a JetBrains Mono 12px label: amber `›` then `you`, `muted`.

### Dev Mate turn
- No bubble; the text sits on `bg` so long answers read like a document.
- Header row: logo mark (20px) + `devmate` in JetBrains Mono 13px `muted`; for any mode except mentor, a chip with the mode name (JetBrains Mono 11px, 1px `line-strong` border, `radius-sm`, padding `1px 6px`, `muted`).
- Body: `.answer` (below).
- Actions row under the last reply, on hover/focus for earlier ones: Copy, Regenerate (icon buttons).
- Thinking: the word `thinking` in mono `muted` followed by the amber caret.
- Stopped: 14px `muted` line, "Stopped before the reply finished."

### `.answer` typography
- IBM Plex Sans 15.5px / 1.7, `text-soft`; `strong` and headings in `text`.
- Headings inside answers: IBM Plex Sans 600, 1.2em/1.1em/1em, 1.2em top margin.
- Lists: markers in `muted`, 0.3em between items.
- Inline code: JetBrains Mono 0.9em, `raised` bg, `radius-sm`, padding `1px 5px`, `text`.
- Links: `amber`, underline 1px with 2px offset.
- Blockquote: 1px `line-strong` border on all sides, `surface` bg, padding `10px 14px`. (Not a coloured left bar.)
- Tables: 1px `line` borders, header row `surface` bg, overflow-x scroll wrapper.
- Care line: when Dev Mate acknowledges how the person feels, render that paragraph as `care` text on `care-soft`, `radius`, padding `8px 12px`. Use it at most once per reply.
  - How it's found: the system prompt (`services/gemini.js`, well-being rules) asks Gemini to start that paragraph with `[care] `. `client/src/lib/care.js` splits it off, hides the tag (also while it is still streaming in), and `Message.jsx` renders it as `.care-line`. The copy button copies the reply without the tag. Replies without the tag render as normal Markdown.
- Streaming: the amber block caret follows the last text node (existing `.is-streaming` selectors; swap the caret colour).

## Code block — `components/chat/CodeBlock.jsx`

- Container: `code-bg`, 1px `line` border, `radius`, overflow hidden.
- Header bar: 36px, bottom border `line`; left: language name in JetBrains Mono 12px `muted` (`code` when unknown); right: ghost button `Copy` → `Copied` with check icon for 1.8s.
- Body: padding `14px 16px`, JetBrains Mono 13.5px / 1.7, horizontal scroll.
- Syntax theme (replace One Dark):

| Token | Colour |
|---|---|
| Plain text, punctuation | `#D6D3C9` |
| Comment | `#9A978C`, upright, not italic (beginners read the comments) |
| Keyword | `#C9A0DC` |
| String | `#A8D5B5` |
| Number, boolean | `#E8B77A` |
| Function name | `#8FC1E3` |
| Class, type | `#F2A93B` |
| Operator | `#B9B6AB` |
| Diff added line | bg `#16211B`, text `#A8D5B5`, `+` gutter |
| Diff removed line | bg `#2A1614`, text `#F28B82`, `-` gutter |

## Composer — `components/chat/Composer.jsx`

- Container: `surface`, 1px `line-strong` border, `radius-lg`; focus-within border `amber`.
- Textarea: IBM Plex Sans 15.5px / 1.6, padding `14px 16px 6px`, grows to 260px then scrolls; placeholder from the mode (`modes.js`), `muted`.
- Bottom row (padding 10px): mode switch (left, scrolls horizontally on narrow screens), character count (shows past 80% of 12,000; turns `alert` and 600 weight past the limit), then Send.
- Send: 36×36 primary icon button with an up-arrow, `aria-label="Send message"`, disabled until there is text. While streaming it becomes Stop: 36×36 secondary button with a filled square icon, `aria-label="Stop generating"`.
- Under the composer: 12px `muted`, centred: "Dev Mate can be wrong. Run the code before you rely on it."

## Menu — `components/chat/Menu.jsx`

- Panel: `surface`, 1px `line-strong`, `radius-lg`, padding 4px, min width 176px, popover shadow.
- Item: 36px tall, IBM Plex Sans 14px, `text-soft`, Lucide icon 16px `muted`, `radius`, hover `raised` + `text`.
- Danger item: `alert` text and icon, hover `alert-soft`.
- Keyboard: Escape closes; arrow keys move between items (add `onKeyDown` roving focus, currently missing).

## Alerts

- Inline error (form, chat): `alert-soft` bg, 1px border `rgba(242,139,130,0.3)`, `radius`, padding `10px 14px`, 14–15px `alert` text, `role="alert"`. Optional ghost "Try again" with a rotate icon on the right.
- Confirmations (`components/ConfirmDialog.jsx`, the `useConfirm()` hook; replaced `window.confirm` and `window.alert`): a small native `<dialog>`: `surface`, `radius-lg`, 400px max, title in JetBrains Mono 18px, body `text-soft`, buttons right-aligned (Secondary "Cancel", Danger-filled "Delete" = `alert` bg with `#0F0F0E` text). Focus goes to Cancel on open.

## Skeletons

`raised` bars, `radius-sm`, pulse between 100% and 60% opacity over 1.4s; static under reduced motion. Sidebar: four 14px bars at 70/55/80/45% width. Conversation: one right-aligned 48px block at 50%, then two 14px lines at 75% and 66%.

## Scrollbars — `.thin-scroll`

6px, thumb `line-strong`, track transparent, thumb hover `faint`.
