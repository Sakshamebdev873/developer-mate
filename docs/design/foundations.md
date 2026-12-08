# Foundations

## Colour

Dark only, for now. Every text pairing below passes WCAG AA (4.5:1) at body size on the background it is listed with.

### Surfaces and lines

| Token | Hex | Use |
|---|---|---|
| `bg` | `#0F0F0E` | Page background, chat column |
| `surface` | `#171715` | Sidebar, composer, cards, example-chat frame |
| `raised` | `#1F1F1C` | Hover rows, active sidebar item, user message, skeleton bars |
| `code-bg` | `#0B0B0A` | Code blocks (one step *darker* than the page, so code reads as inset) |
| `line` | `#2A2A27` | Default 1px borders and dividers |
| `line-strong` | `#3A3935` | Input borders, secondary-button borders, menu border |

### Text

| Token | Hex | Contrast on `bg` | Use |
|---|---|---|---|
| `text` | `#E8E6DF` | 15.4:1 | Headings, primary text |
| `text-soft` | `#B9B6AB` | 9.4:1 | Body copy, answer text, lead paragraphs |
| `muted` | `#9A978C` | 6.6:1 | Labels, captions, placeholders, code comments |
| `faint` | `#6F6C63` | 3.7:1 | Decoration only: line numbers, separators. **Never for text someone must read.** |

### Accent and status

| Token | Hex | Use |
|---|---|---|
| `amber` | `#F2A93B` | Primary buttons, active tab underline, prompt marker `›`, focus ring, highlighted code |
| `amber-deep` | `#D98F1F` | Primary button hover/pressed |
| `amber-soft` | `#2B2113` | Amber-tinted background: selected search match, highlighted code line |
| `on-amber` | `#0F0F0E` | Text and icons placed on amber (9.6:1) |
| `care` | `#A8D5B5` | The empathy line in answers ("Two hours on one bug is draining…") |
| `care-soft` | `#16211B` | Background behind a care line |
| `alert` | `#F28B82` | Error text, destructive menu items |
| `alert-soft` | `#2A1614` | Error banner background |

Rules:
- Amber text is fine on `bg`, `surface` and `raised`. Never put `text` (off-white) on amber; use `on-amber`.
- Don't add a second accent hue. Status colours (`care`, `alert`) appear only when they mean something.
- Selection: `::selection { background: #F2A93B; color: #0F0F0E }`.

## Type

| Role | Family | Size / line height | Weight | Notes |
|---|---|---|---|---|
| Display (landing h1) | JetBrains Mono | `clamp(2.25rem, 5vw, 3.25rem)` / 1.08 | 700 | `letter-spacing: -0.02em`. Keep lines short: mono is wide. |
| H1 (app, auth) | JetBrains Mono | 28px / 1.2 | 700 | |
| H2 (section) | JetBrains Mono | 22px / 1.3 | 700 | |
| H3 | IBM Plex Sans | 18px / 1.4 | 600 | |
| Body | IBM Plex Sans | 16px / 1.6 | 400 | Default for paragraphs |
| Lead | IBM Plex Sans | 18px / 1.6 | 400 | `text-soft`, max 34rem wide |
| Answer | IBM Plex Sans | 15.5px / 1.7 | 400 | Dev Mate replies; max 46rem column |
| UI label / button | JetBrains Mono | 14px / 1 | 500–700 | Tabs, buttons, nav |
| Caption / eyebrow | JetBrains Mono | 12–13px / 1.4 | 400 | `muted` or `amber` |
| Code | JetBrains Mono | 13.5px / 1.7 | 400 | |

Fonts (replace the current link in `client/index.html`):

```html
<link rel="preconnect" href="https://fonts.googleapis.com" />
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
<link href="https://fonts.googleapis.com/css2?family=IBM+Plex+Sans:wght@400;500;600&family=JetBrains+Mono:wght@400;500;700&display=swap" rel="stylesheet" />
```

Casing: mono labels may be lowercase (`mentor`, `debug`, `you ›`). Headings and all sentences use sentence case.

## Spacing

4px base. Use `4, 8, 12, 16, 20, 24, 32, 40, 48, 56, 64, 72`.

- Page gutters: 20px mobile, 40px desktop. Content max width 1160px (landing), 46rem (chat column), 400px (auth form).
- Section rhythm on the landing page: 64–72px between sections, always separated by a 1px `line` rule.
- Inside panels: 16–22px padding.

## Radii

| Token | Value | Use |
|---|---|---|
| `radius-sm` | 3px | Chips, the logo block, inline highlight |
| `radius` | 4px | Buttons, inputs, code blocks, menu items |
| `radius-lg` | 6px | Panels, cards, composer, example-chat frame, menus |

Nothing is fully round except the user avatar initial (circle).

## Elevation

- Default: none. Separate things with a surface step (`bg` → `surface` → `raised`) and a `line` border.
- Popovers and menus only: `border: 1px solid line-strong; box-shadow: 0 12px 32px -12px rgba(0,0,0,0.6)`.
- Mobile drawer scrim: `rgba(0,0,0,0.6)`. No blur.

## Motion

- Colour/background transitions: `120ms ease-out`. Sidebar collapse: `200ms` width.
- Streaming caret: an amber block (`▍`) blinking at 1s `steps(2)`.
- No entrance animations, parallax or typed-out text on the landing page.
- `@media (prefers-reduced-motion: reduce)`: the caret is static, and skeletons don't pulse.

## Focus

`:focus-visible { outline: 2px solid #F2A93B; outline-offset: 2px; border-radius: 4px }`. On amber buttons, use `outline-color: #E8E6DF` so the ring stays visible.

## Icons

Keep `react-icons/lu` (Lucide). Stroke 2, size 16px inline / 18–20px in icon buttons, colour `currentColor`. No filled icons, no icons inside coloured circles.

## Tailwind theme

Paste into `client/src/index.css`, replacing the current `@theme`:

```css
@theme {
  --font-sans: "IBM Plex Sans", ui-sans-serif, system-ui, sans-serif;
  --font-mono: "JetBrains Mono", ui-monospace, "Cascadia Code", monospace;

  --color-bg: #0f0f0e;
  --color-surface: #171715;
  --color-raised: #1f1f1c;
  --color-code-bg: #0b0b0a;
  --color-line: #2a2a27;
  --color-line-strong: #3a3935;

  --color-text: #e8e6df;
  --color-text-soft: #b9b6ab;
  --color-muted: #9a978c;
  --color-faint: #6f6c63;

  --color-amber: #f2a93b;
  --color-amber-deep: #d98f1f;
  --color-amber-soft: #2b2113;
  --color-on-amber: #0f0f0e;

  --color-care: #a8d5b5;
  --color-care-soft: #16211b;
  --color-alert: #f28b82;
  --color-alert-soft: #2a1614;

  --radius-sm: 3px;
  --radius: 4px;
  --radius-lg: 6px;
}
```

And in `@layer base`: `body { @apply bg-bg text-text font-sans; }`, plus `color-scheme: dark` on `html` so native scrollbars and form controls go dark.

### Old token → new token

| Old (graph paper) | New |
|---|---|
| `paper` | `bg` |
| `sheet` | `surface` |
| `grid` | `raised` |
| `line` | `line` |
| `ink` | `text` |
| `ink-soft` | `text-soft` |
| `pencil` | `muted` |
| `marker` / `marker-deep` | `amber` / `amber-deep` |
| `marker-soft` | `raised` (user message), `amber-soft` (highlights) |
| `care` / `care-soft` | `care` / `care-soft` |
| `alert` / `alert-soft` | `alert` / `alert-soft` |
| `slate` | `code-bg` |
