# Submission

**Live app:** https://folio-rho-woad.vercel.app

**Source:** https://github.com/Ahmedalisaber0/folio

**Walkthrough video:** not included

## Included

- Source code and 17 automated tests
- `README.md`: setup, demo accounts and deployment
- `ARCHITECTURE.md`: priorities, decisions and cuts
- `AI_WORKFLOW.md`: how AI tools were used and checked
- `PROMPT.md`: the specification given to the coding assistant

## Demo accounts (no password)

- Alice Morgan: alice@folio.test
- Bob Chen: bob@folio.test
- Carol Diaz: carol@folio.test

## Working

Document creation, renaming, rich-text editing, autosave and deletion; `.txt`, `.md` and `.docx` import up to 2 MB; owner, editor and viewer access; conflict handling; Postgres persistence.

## Incomplete

- The walkthrough video is missing.
- Sign-in is a demo account picker, not real authentication.
- There is no live co-editing or version history, and images and tables are not supported.

## Next 2-4 hours

Real sign-in, live presence and co-editing, version history, and end-to-end browser tests in CI.
