# Log in and sign up — `/login`, `/signup`

File: `client/src/pages/AuthPage.jsx` (one component, `mode="login" | "signup"`). Guests only: a logged-in visitor is redirected to `/chat` by `GuestOnly` in `App.jsx`.

## Purpose

Get someone into their chats with as little friction as possible. Nothing on this page competes with the form.

## Layout

```
┌──────────────────────────────────────────────┐
│ [>_] devmate                                  │  top-left, 24px from edges
│                                              │
│              ~/login                          │  mono 12px muted
│              Log in to Dev Mate               │  H1 mono 28px
│              Pick up where you left off…      │  15px text-soft
│                                              │
│              email                            │
│              [ you@example.com            ]   │
│              password                         │
│              [ ••••••••              (eye) ]  │
│                                              │
│              [        Log in        ]         │  primary, full width
│                                              │
│              New here? Create an account      │
│                                              │
└──────────────────────────────────────────────┘
```

- Page: `bg`, full height, the form column centred both ways, max width 400px, gutters 20px.
- Logo sits top-left on the page (not inside the form), so the form block stays clean. On screens under 640px the logo moves above the form, centred, 32px above the path label.
- No card or border around the form: on a dark background a bordered box adds nothing. The form sits directly on `bg`.

## Content

| | Login | Sign up |
|---|---|---|
| Path label | `~/login` | `~/signup` |
| H1 | Log in to Dev Mate | Create your account |
| Lead | Pick up where you left off. Your chats are saved. | Free to use. Your chats are saved so you can come back to them. |
| Fields | email, password | name, email, password |
| Submit | Log in / Logging in… | Create account / Creating account… |
| Switch | New here? **Create an account** | Already have an account? **Log in** |

The path label is decorative (`aria-hidden="true"`). The H1 is the real heading.

## Fields

All use `.field` from [components.md](../components.md#text-field--field), 16px gap between fields.

- **name** (sign up only): label `your name`, placeholder "Ada", `autocomplete="name"`, max 60.
- **email**: label `email`, `type="email"`, placeholder "you@example.com", `autocomplete="email"`.
- **password**: label `password`; icon button inside the right edge toggles visibility (`aria-label` "Show password" / "Hide password", eye / eye-off icon, `muted`). Login uses `current-password`; sign up uses `new-password` and `minlength=8` with a 13px `muted` hint under the field: "At least 8 characters." linked by `aria-describedby`.

## Submit and switch

- Submit: primary button, full width, 44px, 28px above it. While busy: label changes, button disabled, no spinner needed.
- Switch line: 15px `muted`, link in `text` with a 1px `amber` underline at 3px offset; hover turns the link `amber`.

## States

| State | Treatment |
|---|---|
| Default | As above. The first field gets focus on load. |
| Busy | Submit disabled and relabelled; fields stay editable. |
| Server error | Inline alert (see components) between the last field and submit, `role="alert"`, text from `errorMessage(err)`. Keep the person's input; clear only the password on a wrong-password error. |
| Field invalid (native) | Border `alert`; message from the browser is fine for now. |

## Responsive

Same layout at every width; only the logo placement changes (see Layout). On a phone the form starts 48px below the logo rather than being vertically centred, so the keyboard doesn't push the heading off-screen.

## Accessibility

- `<main>` wraps the form. One `<h1>`.
- Visible labels on every field (the mono lowercase labels are real `<label>` elements).
- The error alert is announced; focus stays on the submit button.
- Password toggle keeps focus on itself after toggling.
