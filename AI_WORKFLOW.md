# AI workflow

## Tools

- **Claude in Chrome** read the brief, proposed the scope, wrote the backend and its tests, tested the app in the browser, set up the Vercel and Neon deployment, and drafted the submission.
- **GitHub Copilot in VS Code** built the interface, wrote the first drafts of these documents and fixed the issues found in testing.

## Ahmed's decisions

- Chose the stack: Next.js, TypeScript and Postgres.
- Chose viewer and editor roles as the one stretch feature.

## Where AI helped most

Writing the backend, interface and tests quickly, and repeating checks across several accounts.

## AI output that had to change

Browser testing found these problems, and each was sent back to be fixed:

- Arabic paragraphs were aligned to the left.
- React reported a missing key in the toolbar.
- Text overlapped on the login page.
- The dashboard header pushed documents below the fold.
- Users were trapped in the editor after their access was removed.

## How it was verified

- 17 automated tests, the type check and the production build pass.
- Claude in Chrome checked formatting, refresh, Word import, roles, removing access, conflicts and deletion in the browser.
- Import, sharing, access rules and conflict handling were checked again on the live deployment.
