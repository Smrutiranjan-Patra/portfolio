# Smrutiranjan Patra — Portfolio

A terminal-themed developer portfolio: frosted-glass terminal windows floating over a live three.js scene, set entirely in JetBrains Mono. Each section is "opened" by a shell command (`whoami`, `cat about.md`, `git log`, `ls ~/projects`, `./contact.sh`), and an optional chatbot answers questions about me.

**Stack:** React 19 · Vite 8 · three.js · plain CSS (custom properties, no framework) · EmailJS · Workbox service worker

## Getting started

```bash
npm install
cp .env.example .env    # then fill in the values you need
npm start               # dev server on http://localhost:5173
npm run build           # production build into build/
npm run preview         # serve the production build
npm run lint            # ESLint (flat config, react-hooks rules)
```

Node.js 22.13 or newer is required (pdf.js needs it).

## Environment variables

Everything here is inlined into the browser bundle at build time, so **it is public**. Never put an API key or other secret in a `REACT_APP_` / `VITE_` variable.

| Variable | Purpose |
| --- | --- |
| `REACT_APP_EMAILJS_SERVICE_ID` | EmailJS service for the contact form |
| `REACT_APP_EMAILJS_TEMPLATE_ID` | EmailJS template for the contact form |
| `REACT_APP_EMAILJS_PUBLIC_KEY` | EmailJS public key (designed to be public) |
| `REACT_APP_CHATBOT_ENABLED` | `true` shows the chatbot. Anything else removes it from the build entirely |
| `REACT_APP_CHATBOT_API_URL` | Your chatbot backend. Empty means local mode (see below) |

If the EmailJS variables are missing, the form says so and points visitors to the email link instead of failing silently.

Set the same variables in your host's dashboard (Vercel, Netlify, …) for production builds. They are read at **build** time, so redeploy after changing them.

## Chatbot

The chat UI is in `src/chat/` and is controlled entirely by environment variables:

- **`REACT_APP_CHATBOT_ENABLED` is not `true`:** no launcher, and no chat code in the build. The flag is a compile-time constant (`__CHATBOT_ENABLED__` in `vite.config.js`), so the bundler drops the code.
- **Enabled, no API URL ("local mode"):** answers come from `src/chat/localResponder.js`, a keyword router over `src/data/portfolio.js`. It never invents anything. Useful for demos and UI work. The header shows a `local mode` badge.
- **Enabled with an API URL ("online"):** the conversation is posted to your backend.

### Backend contract

```http
POST {REACT_APP_CHATBOT_API_URL}
Content-Type: application/json

{ "messages": [ { "role": "user", "content": "What is your tech stack?" } ] }
```

The last 12 turns are sent, oldest first. Failed turns are not included. Respond with **either**:

- any text type (e.g. `text/plain`) with the reply as the body, preferably streamed: it is read as it arrives, so the answer starts appearing while the model is still writing it (Rusty, the backend in `../rusty`, does this), or
- `Content-Type: application/json` and `{ "reply": "..." }`.

Either way the reply is typed out on screen a couple of characters per frame, catching up when the stream gets ahead. Visitors with reduced motion turned on see text as soon as it arrives. The speed is set by `CHARS_PER_FRAME` in `src/chat/chatClient.js`.

Any non-2xx status shows an error line with a retry button. The request is cancelled if the visitor presses stop, clears the chat, or leaves.

Your backend is where the model key lives. It should also:

- allow your site's origin (CORS),
- rate-limit,
- keep its system prompt grounded in your real resume.

### Trying the UI

```bash
REACT_APP_CHATBOT_ENABLED=true npm start
```

## Deploying to Netlify

The site deploys on Netlify. [`netlify.toml`](netlify.toml) holds the build settings and overrides the Netlify UI:

- **Build:** `npm run build`, published from `build/`, on Node 24.
- **Caching:** hashed files in `/assets` are cached for a year, and the service worker is always revalidated, so visitors never get stuck on an old version.
- **Security headers:** a Content-Security-Policy (no inline scripts, no framing), `nosniff`, a strict referrer policy, and a permissions policy.

### One-time setup in the Netlify UI

Environment variables are read at **build** time, so they must exist on Netlify, not just in your local `.env`. Go to **Site configuration → Environment variables** and add:

| Variable | Value |
| --- | --- |
| `REACT_APP_EMAILJS_SERVICE_ID` | from EmailJS |
| `REACT_APP_EMAILJS_TEMPLATE_ID` | from EmailJS |
| `REACT_APP_EMAILJS_PUBLIC_KEY` | from EmailJS |
| `REACT_APP_CHATBOT_ENABLED` | `true` to show Rusty |
| `REACT_APP_CHATBOT_API_URL` | your chatbot backend, once it exists |

Use the scope **All deploy contexts** so pull-request deploy previews get them too. Then go to **Deploys → Trigger deploy → Deploy site**. Changing a variable always needs a new deploy.

Every pull request gets a deploy preview URL from Netlify. Check the change there before merging.

### Hosting the chatbot backend

Netlify Functions run JavaScript, TypeScript or Go, not Python. For Rusty's backend, either:

- host the Python service elsewhere (Render, Railway, Fly.io) and set `REACT_APP_CHATBOT_API_URL` to it, or
- write it as a Netlify Function, so it's served from the same site.

Either way, keep the model API key as a plain server-side variable such as `GROQ_API_KEY`. Never prefix it with `REACT_APP_`, because those values ship to the browser.

The CSP allows the site to call any HTTPS endpoint (`connect-src 'self' https:`), so no header change is needed when you add the backend URL.

## Project structure

```
src/
  main.jsx               entry: font, global styles, service worker
  App.jsx                page composition; decides 3D on/off and chat on/off
  config.js              env-driven configuration (single place that reads env)
  data/portfolio.js      ALL site content: edit this, not the components
  styles/global.css      design tokens, glass, buttons, type, reveal animation
  components/
    TerminalWindow.jsx   the core primitive: glass window + title bar + 3D tilt
    PromptLine.jsx       `user@host:~$ command`, typed in when scrolled into view
    SectionHead.jsx      prompt + headline + lede for each section
    Hero / About / Experience / Projects / Skills / Contact / Footer
    TopBar.jsx           nav with scroll-spy, colour scheme picker, resume
    ResumeDialog.jsx     resume in a native <dialog>
    PdfPages.jsx         draws PDF pages with pdf.js (same on every browser)
    SceneBackdrop.jsx    mounts the three.js scene, or a CSS 3D fallback
  three/
    gridScene.js         the WebGL scene (framework-free, small public API)
    capabilities.js      decides whether a device gets WebGL
  chat/
    ChatWidget.jsx       chat UI (lazy chunk)
    chatClient.js        transport: JSON or streamed text, abortable
    localResponder.js    local mode answers from site content
  hooks/                 useInView, useTypewriter, useTilt, useActiveSection, …
  lib/                   accent schemes, display hash helper
```

## Design notes

- **Glassmorphism that stays readable.** Panels are about 66% opaque with an 18px backdrop blur, a top highlight, and an accent-tinted gradient rim. Section headings get their own glass panel, because the 3D scene passes behind them. Phones drop the blur, which is costly over WebGL, and use near-opaque panels instead.
- **Colour schemes, not light/dark.** Matrix green, retro amber and ice cyan, from one table in `src/lib/accent.js` that drives both the CSS custom properties and the three.js materials. The choice is saved in `localStorage`.
- **3D, progressively.** `gridScene.js` builds everything procedurally: a looping wireframe terrain with an occluder so hidden lines don't show, rotating wireframe shapes, particles, and a canvas-generated glow. Scroll flies the camera forward and the pointer adds parallax. Cards tilt in 3D under the pointer (`useTilt`).
- **Terminal metaphors carry the content:**
  - a neofetch panel for the summary,
  - `git log --graph` for experience, with refs like `HEAD -> main` and an expandable `git show --stat` per role,
  - `tree` for skills,
  - an interactive `contact.sh` whose status prints as `[ OK ]` / `[FAIL]`,
  - a vim-style status line as the footer.

## Performance

- three.js (about 135 kB gzipped) is a separate chunk, loaded only on capable devices after the content paints. It is skipped for reduced motion, Save-Data, low memory, few CPU cores, or no WebGL. Those devices get a pure-CSS perspective grid instead.
- The resume is drawn with pdf.js instead of the browser's built-in PDF viewer. Built-in viewers misbehave in frames: Chrome mis-sizes the page, Android Chrome shows nothing, and iOS Safari shows only page one. pdf.js and its worker load only when the resume is opened.
- The service worker precaches only the core HTML, CSS and JS. The 3D, chat and pdf.js chunks are cached at runtime, so visitors who never need them never download them.
- The font is self-hosted with `@fontsource-variable/jetbrains-mono`: no third-party font requests, and subsets load by `unicode-range`.
- Production builds ship without source maps.

## Accessibility

- A skip link, landmarks, and labelled sections.
- Scroll-spy sets `aria-current` on the nav.
- Every control is a real `<button>` or link with a visible focus ring.
- Typed-out text always has its full version in the accessible name.
- `prefers-reduced-motion` disables WebGL, tilt, typing and entrance animations.
- The resume uses a native modal `<dialog>`: focus trap, Escape, and focus return.
- The chat log is an `aria-live` region. Escape closes the chat and returns focus to the launcher.

## Editing content

All copy lives in `src/data/portfolio.js`: jobs, projects, skills, section commands, and the chatbot's welcome and suggested questions. Components only render it.
