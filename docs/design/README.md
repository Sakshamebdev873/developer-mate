# Dev Mate design: Terminal Amber

Dev Mate's visual direction for the revamp. It is a dark, quiet interface that reads like a developer tool: a near-black background, warm off-white text, and one amber accent. Headings and labels are set in monospace, and long reading text in a sans.

Visual reference: the **A · Terminal Amber** board on the design canvas, https://claude.ai/artifact/FEwc25bW5Tif47FymWUktA#artboard-Main

## Documents

| File | What it covers |
|---|---|
| [foundations.md](foundations.md) | Colour, type, spacing, radii, elevation, motion, and the Tailwind `@theme` block to paste into `client/src/index.css` |
| [components.md](components.md) | Logo, buttons, fields, menus, code blocks, messages, composer, mode switch, alerts, skeletons |
| [pages/landing.md](pages/landing.md) | `/`, the marketing page |
| [pages/auth.md](pages/auth.md) | `/login` and `/signup` |
| [pages/chat.md](pages/chat.md) | `/chat` and `/chat/:id`, the app: sidebar, conversation, composer, and every state |
| [pages/utility.md](pages/utility.md) | 404 page and full-page loading screen |

## Principles

1. **A tool, not a toy.** The product helps beginners get unstuck. The interface should feel calm and dependable, like a good editor, not like a demo.
2. **Amber is a signal.** Amber marks the primary action, the active state, the user's prompt marker, and the highlighted line in code. If everything is amber, nothing is. Keep it to roughly one amber element per region of the screen.
3. **Mono for structure, sans for reading.** JetBrains Mono carries the brand: headings, labels, buttons, prompts and code. IBM Plex Sans carries anything someone reads for more than a line, above all Dev Mate's answers.
4. **Flat and bordered.** Depth comes from a one-step change in surface colour and a 1px line, not from shadows, gradients or blur.
5. **Kind, plain copy.** The terminal flavour lives in small labels (`you ›`, `// coding mentor for beginners`). Real sentences stay in normal sentence case and plain English. Beginners must never have to decode a joke to find a button.

## What to avoid (the "vibe-coded" tells)

- Gradient backgrounds or gradient text, glows, neon, glassmorphism, `backdrop-blur` panels
- Purple or blue "AI" gradients, sparkle icons as decoration, emoji as icons
- CRT effects: scanlines, green-on-black, flicker, text that types itself out on marketing pages
- Grids of identical rounded cards with an icon in a soft-coloured circle
- Pill-shaped buttons, oversized drop shadows, coloured left-border "callout" cards
- ASCII art or fake shell commands that someone has to understand to use the page

## Build order

Done (December 2026). Kept for reference.

1. Replace the `@theme` block in `client/src/index.css` with the one in [foundations.md](foundations.md#tailwind-theme), and swap the Google Fonts link in `client/index.html`.
2. Update the shared classes (`.btn-*`, `.field`, `.icon-btn`, `.answer`, `.caret`) per [components.md](components.md).
3. Rebuild pages in this order: chat (most used), auth, landing, utility.
4. Delete the old graph-paper utilities (`.graph-paper`, `.marker`, `.marker-draw`) once nothing uses them.
