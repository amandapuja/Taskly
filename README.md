# Taskly

A meeting-to-delivery workspace for The Solutionists, IFEST 2026.

## Run

Serve this directory over localhost with Node 22+ using `npx vercel dev`. Use `node --test tests/*.test.mjs` for the planning engine. The browser also runs in local mode on a static server.

## Privacy

Projects and team data are stored in this browser. Export a project JSON backup before switching devices. No automatic sharing. AI mode sends only meeting text, date and task titles to the server for extraction. Review drafts and edit owners, hours, dates and blockers before applying. Local mode uses sentence rules only.

## Deployment

Import the repository on Vercel as Other, no build step. Set GEMINI_API_KEY for the server function, never in browser code. GEMINI_MODEL is optional. No credentials belong in Git.
