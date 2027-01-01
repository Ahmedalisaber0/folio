# Folio

Folio is a lightweight document editor with owner, editor, and view-only access. It is built with Next.js App Router, TypeScript, TipTap, and Postgres-compatible storage.

## Features

- Passwordless demo sign-in and separate owned/shared document lists
- Rich text editing with headings, emphasis, lists, undo, and redo
- Version-checked autosave with an explicit conflict choice
- Owner-managed sharing with viewer/editor roles
- Import `.txt`, `.md`, and `.docx` files up to 2 MB
- Sanitized imported and saved HTML

## Local setup

Requires Node.js 20.9 or newer and npm.

```sh
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). Without environment variables, Folio uses embedded PGlite storage in `.data/`.

## Demo accounts

Sign in at `/login` and pick an account. Demo sign-in has no password; these accounts are shared demo identities.

| Name | Email |
| --- | --- |
| Alice Morgan | `alice@folio.test` |
| Bob Chen | `bob@folio.test` |
| Carol Diaz | `carol@folio.test` |

Use the account switcher to test sharing between demo users.

## Tests and checks

```sh
npm test
npm run typecheck
npm run build
```

The backend tests cover document permissions, version conflicts, sanitization, and file conversion. Browser-level UI checks should also cover create/edit/refresh, each import type, sharing/revocation, and a two-tab conflict.

## Environment variables

| Variable | Required | Purpose |
| --- | --- | --- |
| `DATABASE_URL` | No for local development; yes for Vercel | Postgres connection string. When absent locally, `.data/` is used. |
| `SESSION_SECRET` | Required when `DATABASE_URL` is set | Secret used to sign the demo session cookie. Keep it private. |

Start from `.env.example` for local configuration. Never commit `.env` files or `.data/`.

## Deployment

Live app: https://folio-rho-woad.vercel.app (Vercel with Neon Postgres).

To deploy your own copy on Vercel, connect a persistent Postgres provider, set `DATABASE_URL` and a private `SESSION_SECRET` in the deployment environment, then test the live URL and sharing/persistence in a private browser window. Demo sign-in is not real authentication and is not suitable for production user accounts.

## Known limits

- Sign-in is a demo account picker, not real authentication.
- There is no live co-editing, comments, version history, images, or tables.
- Document saves use optimistic version checks; a conflicting edit requires the user to choose which version to keep.
- Imported content is converted to supported rich-text HTML and sanitized.
