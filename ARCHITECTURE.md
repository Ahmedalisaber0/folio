# Architecture notes

## Priorities

Keep the app small and explainable; enforce permissions and sanitization on the server; prevent a stale save from silently replacing a newer document; support local development without a hosted database.

## Key decisions and tradeoffs

- Next.js App Router provides server-rendered session checks and API routes in one app.
- `lib/documents.ts` is the permission boundary. Pages and client UI call existing API routes rather than duplicating access rules.
- TipTap stores formatted HTML. `lib/sanitize.ts` remains the allowlist boundary for writes.
- Autosave waits 800 ms after editing and serializes writes against the document version. A `409` asks the user to load the latest version or explicitly keep their draft.
- PGlite is convenient for local work; it is not persistent Vercel storage. Deployment needs Postgres and a private session secret.
- Demo identities make sharing easy to demonstrate but are not authentication for real users.
- Plain CSS and system fonts avoid a UI framework and external font dependency.

## Deliberate cuts

No live co-editing, comments, version history, images, tables, real authentication, or deployed environment.

## Next 2–4 hours

1. Complete local checks and manually test the editor, import formats, sharing, and conflict flow in a browser.
2. Walk through the code and update the AI workflow notes with Ahmed's own contributions and review.
3. If Ahmed chooses, push the reviewed commit; then Ahmed can connect Vercel and Neon from the browser and verify the live app.
