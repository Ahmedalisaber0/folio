# Submission status

## Included

- Next.js/TypeScript application with a document dashboard and TipTap editor
- Passwordless demo-account picker
- Owner/editor/viewer access and owner-managed sharing
- `.txt`, `.md`, and `.docx` import support (up to 2 MB)
- Version-checked autosave and conflict handling
- Backend tests for permission rules, saves, sanitization, and imports

## Live URL

Not deployed. Ahmed plans to connect Vercel and Neon from the browser after reviewing and pushing the local commit.

## Demo accounts

- Alice Morgan — `alice@folio.test`
- Bob Chen — `bob@folio.test`
- Carol Diaz — `carol@folio.test`

Demo sign-in has no password and is not real authentication.

## Verification

Pending local execution of tests, typecheck, production build, and the requested browser flows. Update this section with the exact checks completed and anything not tested.

## Incomplete / next

- No deployment or live URL yet.
- Add Ahmed's confirmed personal changes/rejections/verifications to [AI_WORKFLOW.md](./AI_WORKFLOW.md).
- Verify create/rename/format/refresh, all three import types, viewer/editor access, role changes, revocation, and a two-tab `409` conflict.
