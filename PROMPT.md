# Finish and ship Folio

You are working with Ahmed on a timed take-home (about 3h 50m left as of 18:45 Cairo time; aim to have the app deployed within 2 hours). Folio is a lightweight collaborative document editor inspired by Google Docs. AI tools are explicitly allowed. Ahmed must understand and be able to explain everything, so keep the code small and plain.

## Already done: do not rebuild
Next.js (App Router) + TypeScript + Postgres. Read `lib/` and `app/api/` first.
- `lib/documents.ts`: all access rules (owner / editor / viewer), sharing, versioned saves
- `lib/import.ts`: .txt, .md, .docx to sanitized HTML (2 MB limit)
- `lib/sanitize.ts`: the single HTML allowlist, applied on every write
- `lib/db.ts`: Postgres when `DATABASE_URL` is set, otherwise embedded PGlite in `.data/`
- `lib/session.ts`: passwordless demo sign-in (Alice, Bob, Carol) with a signed cookie
- 17 passing tests in `tests/`

Start with `npm install` and `npm test`. The UI has not been written, and `npm run typecheck`, `npm run build` and real Postgres have not been tried yet. If TypeScript 7 doesn't work with this Next version, pin TypeScript 5.

## Build
1. **/login**: pick one of the three demo accounts. Say plainly that it is a demo sign-in with no password.
2. **/ (dashboard)**: separate "Owned by you" and "Shared with you" sections; shared items show the owner and role. New document, Import file (state ".txt, .md or .docx, up to 2 MB" next to the button), delete with confirmation (owner only), useful empty states, switch account.
3. **/docs/[id] (editor)**: TipTap with StarterKit (v3 already includes underline and links; configure headings 1-3). Use `immediatelyRender: false`.
   - Toolbar: bold, italic, underline, H1-H3, bulleted list, numbered list, undo, redo, with active states and accessible labels
   - Editable title
   - Autosave about 800 ms after typing stops, through `PATCH /api/documents/[id]` with `{ title, content, baseVersion }`. Never run two saves at once. Show Saving / Saved / Couldn't save with Retry. Save before navigating away and warn on unload if there are unsaved changes.
   - On 409, never overwrite silently: offer "Load latest" or "Keep mine"
   - Viewers get a read-only page, a "View only" label and no toolbar
   - Owner-only Share dialog: add by email with a role, change role, remove access, show server errors inline
   - Text direction should be automatic so Arabic and English both read correctly
4. Redirect signed-out users to /login, and show a clear not-found page for documents the user can't open.

Design: calm, clean, readable, responsive, visible keyboard focus. Plain CSS, no UI framework.

Out of scope: real-time collaboration, comments, version history, real authentication, images and tables.

## Verify
Run typecheck, tests and a production build. Then run the app and check: create, rename, format, refresh; import each file type; share as viewer and then as editor between two accounts; revoke; a 409 conflict with two tabs. Fix what fails. Say what you actually tested and what you didn't.

## Documents to write
- `README.md`: features, supported file types, local setup, tests, env vars, deployment, demo accounts, known limits
- `ARCHITECTURE.md`: short; priorities, key decisions, tradeoffs, deliberate cuts, next 2-4 hours
- `AI_WORKFLOW.md`: a draft from facts only. Claude in Chrome read the brief, proposed the scope and wrote the backend and its tests; Claude Code did the rest. Ask Ahmed what he personally changed, rejected and verified. Never invent this; leave a clear TODO until he answers.
- `SUBMISSION.md`: what is included, live URL, demo accounts, what works, what is incomplete, what comes next
- `VIDEO_URL.txt`: placeholder

## Ship, with Ahmed
1. Initialize git with a sensible `.gitignore` check (no `.env`, no `.data`). Ask before pushing to his GitHub repo.
2. Vercel: import the repo, add Neon Postgres from Vercel's Storage / Marketplace so `DATABASE_URL` is set, and add `SESSION_SECRET` (`openssl rand -hex 32`). Ahmed enters secrets himself; never print them in chat.
3. Test the live URL in a private window, including sharing and persistence after refresh. Make sure Vercel deployment protection doesn't block reviewers.

Work in this order: editor and dashboard, sharing UI, verify, deploy, documents. Give Ahmed a short explanation of each main part as you finish it. Begin now.
