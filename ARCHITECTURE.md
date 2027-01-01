# Architecture notes

## Priorities

Keep the app small and explainable; enforce permissions and sanitization on the server; prevent a stale save from silently replacing a newer document; support local development without a hosted database.

## Key decisions and tradeoffs

- Next.js App Router provides server-rendered session checks and API routes in one app.
- `lib/documents.ts` is the permission boundary. Pages and client UI call existing API routes rather than duplicating access rules.
- TipTap stores formatted HTML. `lib/sanitize.ts` remains the allowlist boundary for writes.
- Autosave waits 800 ms after editing and serializes writes against the document version. A `409` asks the user to load the latest version or explicitly keep their draft.
- PGlite is convenient for local work; it is not persistent Vercel storage. The live app uses Neon Postgres and a private session secret.
- Demo identities make sharing easy to demonstrate but are not authentication for real users.
- Plain CSS and system fonts avoid a UI framework and external font dependency.

## Deliberate cuts

- Live co-editing would have taken most of the time available. Conflict detection protects work in the meantime.
- Real authentication was replaced by demo accounts so sharing is easy to review.
- Comments, version history, images and tables were left out to keep the scope small.

## Next 2-4 hours

1. Real sign-in
2. Live presence and co-editing
3. Version history
4. End-to-end browser tests in CI
