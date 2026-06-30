# Project Context

This repository contains Digitalis, a local-first virtual wedding planner prototype for Indonesian couples. The current production path is the Next.js App Router app under `src/`; the older static prototype remains in `index.html`, `server.js`, `assets/`, and `legacy/` as a reference.

## Current State

- Framework: Next.js App Router with React.
- Data layer: browser `localStorage` seeded with demo wedding data.
- Main app shell: `src/components/layout/DigitalisShell.jsx`.
- Shared prototype logic: `src/lib/digitalis/`.
- Route folders: `src/app/dashboard`, `assistant`, `sections`, `board`, `budget`, `vendors`, `guests`, `calendar`, `timeline`, `parent`, `checklist`, and `whatsapp`.
- Static fallback: `npm run serve:static` serves the legacy prototype on port 3001.
- Deployment target: Vercel with standard Next.js settings.

## Local Workflow

Use Node 20.9 or newer. The repo has `.nvmrc` set to Node 22.

```bash
npm install
npm run dev
npm run verify
```

Open the Next.js app at `http://localhost:3000` and use **Try demo workspace** to load seeded data. Use **Reset demo data** or clear browser local storage to reset the prototype.

## Verification Baseline

On 2026-06-30, a clean local checkout passed:

```bash
npm run verify
```

That runs module syntax checks and `next build`, prerendering all current app routes successfully.

## Product Direction

The README frames Digitalis as a wedding-specific planning workspace, closer to Jira or Trello but tailored for couples and wedding operations. The intended growth path is dashboard, planning sections, kanban tasks, guest management, vendor tracking, budget/payment tracking, documents, timeline planning, WhatsApp automation, subscriptions, Supabase, and Vercel deployment.

## Recommended Improvement Queue

1. Add route smoke tests so core pages fail fast when a refactor breaks rendering.
2. Address the current npm audit finding around transitive `postcss` through Next. A local test showed an npm `overrides` entry for `postcss@8.5.16` clears `npm audit` and keeps `npm run verify` passing, but the lockfile should be updated and reviewed carefully in a normal dependency-change commit.
3. Convert the largest `.mjs` renderers into regular React components one feature at a time, starting with the planning board.
4. Keep `src/` as the source of truth and use `legacy/` only for comparison.
5. Define the Supabase schema before replacing the localStorage persistence layer.

## Git Notes

The repository remote is:

```bash
git remote -v
# origin https://github.com/kennyjohan22/virtual-wo-kenny.git
```

If local shell GitHub credentials are unavailable, the Codex GitHub connector can still read and write repository files. For normal local pushes, configure HTTPS credentials or switch the remote to an authenticated SSH setup.
