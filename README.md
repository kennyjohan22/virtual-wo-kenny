# Digitalis - Virtual Wedding Planner

Digitalis is a local-first virtual wedding planner prototype for Indonesian couples. It is designed as a wedding-specific planning workspace where couples can manage tasks, vendors, guests, budget, payments, deadlines, family coordination, and WhatsApp-ready reminders in smaller focused sections.

The long-term product direction is similar to Jira or Trello, but tailored for weddings: a dashboard, section-based planning, kanban board, guest management, vendor tracking, budget tracking, document tracking, timeline planning, WhatsApp automation, subscriptions, Supabase, and Vercel deployment.

## Current Repo Diagnosis

- Main framework: Next.js App Router with React.
- Current data layer: browser `localStorage` with seeded demo data. Supabase is not connected yet.
- Active source of truth: `src/`.
- Legacy reference: `legacy/` keeps the original monolith for comparison.
- Static fallback: `index.html` and `server.js` can still run the prototype without Next.js.
- Deployment target: Vercel can deploy this as a standard Next.js app.
- Build status: `npm run build` should prerender the current routes as static pages.

This folder is organized as a bridge from the original prototype into a scalable Next.js app. The shell is a client component, while the feature views are split into route folders and shared Digitalis modules.

## Main Project Structure

```text
.
├── src/
│   ├── app/
│   │   ├── layout.jsx              # Root Next.js layout, metadata, global CSS
│   │   ├── page.jsx                # Home route, opens dashboard
│   │   ├── dashboard/              # Dashboard route
│   │   ├── assistant/              # Assistant inbox route
│   │   ├── sections/               # Wedding sections route
│   │   ├── board/                  # Kanban planning board route
│   │   ├── budget/                 # Budget tracker route
│   │   ├── vendors/                # Vendor tracker route
│   │   ├── guests/                 # Guest manager route
│   │   ├── calendar/               # Calendar route
│   │   ├── timeline/               # Alias route for calendar/timeline
│   │   ├── parent/                 # Parent/family view route
│   │   ├── checklist/              # Alias route for planning board
│   │   └── whatsapp/               # WhatsApp template route
│   ├── components/
│   │   ├── layout/DigitalisShell.jsx
│   │   └── ui/                     # Small shared UI primitives
│   └── lib/digitalis/
│       ├── core.mjs                # App boot, routing, actions, shared context
│       ├── workspace.mjs           # Demo data, workspace creation, helpers
│       ├── metrics.mjs             # Dashboard, budget, calendar metrics
│       ├── constants.mjs           # Categories, statuses, route paths
│       ├── storage.mjs             # localStorage persistence
│       └── reactRoot.mjs           # React view mounting bridge
├── public/assets/                  # Next.js public assets
├── assets/                         # Static fallback assets
├── artifacts/                      # Design screenshots/reference images
├── legacy/                         # Original monolith preserved for reference
├── index.html                      # Static fallback prototype
├── server.js                       # Static fallback server
├── next.config.mjs
├── package.json
└── package-lock.json
```

## Recommended Folder Direction

Keep `src/` as the main app. As the project grows, use this structure:

```text
src/
├── app/                            # Routes only
├── components/                     # Shared visual components
├── features/                       # Future feature modules by domain
│   ├── budget/
│   ├── guests/
│   ├── vendors/
│   ├── planning-board/
│   └── whatsapp/
├── lib/
│   ├── digitalis/                  # Existing prototype logic during migration
│   ├── supabase/                   # Future Supabase client/server helpers
│   └── utils/
└── styles/
```

Do not rewrite the whole app at once. Migrate one feature at a time from the current `src/lib/digitalis` bridge into clearer feature modules.

## Local Setup

Use Node.js 20.9 or newer. Node 22 is recommended for local development.

```bash
nvm use
npm install
npm run dev
```

Open:

```text
http://localhost:3000
```

Useful scripts:

```bash
npm run dev             # Start local Next.js development server
npm run build           # Create production build
npm run start           # Run production build locally after npm run build
npm run check:modules   # Syntax-check the Digitalis .mjs modules
npm run verify          # Run module checks and production build
```

## Static Prototype Fallback

The older static fallback is still available:

```bash
npm run serve:static
```

Open:

```text
http://localhost:3001
```

Use this only as a fallback or reference. The Next.js app in `src/` is the main version.

## Demo Account

Use **Try demo workspace** on the login screen for seeded cards, vendors, guests, budget data, calendar items, sections, and WhatsApp templates.

The prototype stores demo data in browser `localStorage`. To reset data, use **Reset demo data** in the app sidebar or clear local storage in the browser.

## Vercel Deployment

1. Push this repository to GitHub.
2. In Vercel, create a new project and import the GitHub repository.
3. Use the default Next.js settings:
   - Framework Preset: Next.js
   - Install Command: `npm install`
   - Build Command: `npm run build`
   - Output Directory: leave empty/default
4. Deploy.

No environment variables are required for the current local-first prototype.

When Supabase work begins, add these variables in Vercel Project Settings and in a local `.env.local` file:

```text
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=
```

Never expose service-role keys through `NEXT_PUBLIC_*` variables.

## Next Feature Roadmap

1. Stabilize the current prototype
   - Add basic smoke tests for route rendering.
   - Convert the most important `.mjs` renderers into normal React components.
   - Keep the current minimalist wedding dashboard design intact.

2. Define the Supabase data model
   - Users and couple profiles.
   - Wedding workspaces.
   - Tasks/cards/columns.
   - Vendors and vendor contacts.
   - Guests and RSVP status.
   - Budgets, payments, and documents.
   - Activity logs and assistant inbox items.

3. Add authentication
   - Replace mock login with Supabase Auth.
   - Support email/password first.
   - Add Google login after the email flow is stable.

4. Build core planning workflows
   - Kanban board CRUD.
   - Guest import/export.
   - Vendor/contact tracking.
   - Budget and payment tracking.
   - Timeline and checklist views.

5. Add automation and monetization
   - WhatsApp reminder automation.
   - Subscription/payment plans.
   - Role-based family or planner access.
   - Production analytics and error monitoring.

