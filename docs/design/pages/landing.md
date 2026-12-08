# Landing page — `/`

File: `client/src/pages/Landing.jsx`. Public. Shows the same page to logged-in people, with the calls to action swapped.

## Purpose

Explain in under ten seconds what Dev Mate is (a patient coding mentor for beginners), show a real exchange, and get people to sign up.

## Layout (desktop, ≥1024px)

```
┌───────────────────────────────────────────────────────────────┐
│ [>_] devmate                    modes  how it answers  log in [sign up →] │  header, 1px line below
├───────────────────────────────────────────────────────────────┤
│ // coding mentor for beginners    │ ┌ mentor │debug│ explain │ review ┐ │
│ Stuck on code?                    │ │ you › been stuck for 2 hours…     │ │
│ Ask like you'd ask a friend.      │ │ devmate › (care line)              │ │
│ Lead paragraph                    │ │ answer text with `var` / `let`     │ │
│ [$ create free account] [I have…] │ │ ┌ code block, `let` highlighted ┐ │ │
│ ─────────────────────────────     │ │ › paste your error…      [send]   │ │
│ answers │ code │ tone              │ └───────────────────────────────────┘ │
├───────────────────────────────────────────────────────────────┤
│ $ devmate --mode                                               │
│ ┌ 01 mentor ┬ 02 debug ┬ 03 explain ┬ 04 review ┐  4-column table   │
├───────────────────────────────────────────────────────────────┤
│ It checks in, not just checks code   │  example care line + answer │
├───────────────────────────────────────────────────────────────┤
│ footer: disclaimer · © · links                                  │
└───────────────────────────────────────────────────────────────┘
```

Container max width 1160px, gutters 40px. Every section is separated by a 1px `line` rule; no alternating background bands.

## Sections

### 1. Header
- Height ~72px, padding `24px 0`, bottom border `line`.
- Left: Logo (links to `/`, `aria-label="Dev Mate home"`).
- Right nav, JetBrains Mono 13px `muted`: `modes` and `how it answers` (anchor links to sections 3 and 4), `log in` (ghost), `sign up →` (primary, compact).
- Logged in: replace the last two with one primary `Open your chats` → `/chat`.
- Not sticky.

### 2. Hero
- Two columns: copy (flex `1 1 440px`), example chat (flex `1 1 460px`), 56px gap, padding `72px 0 64px`.
- Eyebrow: `// coding mentor for beginners`, JetBrains Mono 13px `amber`.
- H1 (Display): "Stuck on code? / Ask like you'd ask a friend." Forced break after the question.
- Lead (18px `text-soft`, max 470px): "Dev Mate explains bugs step by step, writes example code with comments, and notices when you're having a rough day."
- Buttons, 12px gap: primary `$ create free account` → `/signup`; secondary `I have an account` → `/login`. Logged in: one primary `Open your chats`.
- Facts row: a 3-column `<dl>` under a `line` rule, columns divided by `line`: `answers` / step by step, `code` / commented, `tone` / patient. Terms in mono 12px `muted`, values in 15px `text`.

#### Example chat (`<figure aria-label="Example conversation with Dev Mate">`)
A static copy of the chat UI, so the landing page shows the product rather than describing it.
- Frame: `surface`, 1px `line`, `radius-lg`.
- Tab row with the four modes; `debug` is selected (amber underline). These are decorative: render them as `<span>`s inside the figure, not buttons, so keyboard users don't land on controls that do nothing.
- `you ›` line, mono 14px: "been stuck for 2 hours. why does my loop print 5 five times?? i feel so dumb"
- `devmate ›` label, then a care line in `care`: "Two hours on one bug is draining, and this one catches nearly everyone."
- Answer: "The cause: `var` gives the whole loop one shared `i`. Use `let` to get a fresh one each time round:"
- Code block with `let` on an amber highlight (`on-amber` text).
- A disabled-looking composer line at the bottom: `› paste your error and the code…` and `⏎ send` (also decorative).

### 3. Modes — `id="modes"`
- Heading (H2 mono): `$ devmate --mode`, with a one-line sans subhead under it in `text-soft`: "Switch modes at any point in a conversation. Each one changes how Dev Mate answers."
- A 4-column table built as a CSS grid with 1px `line` gaps (grid bg = `line`, cells = `bg`), so it reads as one ruled table, not four cards.
- Each cell, padding 22px:
  - `01 mentor` in mono 14px `amber`
  - Description (15px `text-soft`) from `MODE_DETAIL`
  - Example prompt (mono 13px `muted`) from `MODE_EXAMPLES`, in quotes
- Tablet: 2×2. Mobile: one column.

### 4. How it answers — `id="how-it-answers"`
- Two columns. Left: H2 "It checks in, not just checks code" (sans 600 here is fine; mono also works) and the existing paragraph.
- Right: a small static example: a frustrated user line, then a care line and the start of an answer, in the same style as the hero figure but without tabs or composer.

### 5. Footer
- Top border `line`, padding `32px 0`, 13px `muted`.
- Left: "Answers come from Google Gemini and can be wrong. Run the code before you rely on it."
- Right: `© {year} Dev Mate`, and the log in / sign up links if logged out.

## Responsive

| Width | Change |
|---|---|
| < 1024px | Hero stacks: copy first, figure below at full width. Modes go 2×2. |
| < 640px | Gutters 20px. Display size bottoms out at 36px. Header nav keeps only `log in` and `sign up →`. Facts row stays 3 columns but values drop to 14px. Modes one column. Code block scrolls horizontally. |

## Accessibility

- One `<h1>` (the hero headline). Sections use `<h2>`.
- Decorative tabs and composer inside the figure aren't focusable.
- The `>_` mark has `aria-hidden="true"`; the link name comes from `aria-label`.
- Amber eyebrow text on `bg` passes (9.6:1).

## Copy notes

Keep the current honest tone. No "AI-powered", "revolutionary", "10x" or invented numbers. No testimonials until there are real ones.
