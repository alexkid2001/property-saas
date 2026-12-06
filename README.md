# Property SaaS

React + TypeScript workspace for property management.

## UI

Material UI (MUI) is the default component library for `apps/web`. Use MUI
components and `sx`/theme styling for new UI; use `@mui/icons-material` for icons.
Import components from their individual package paths. Shared business types and
labels stay in `packages/shared`; presentation styles belong in the web app.

MUI uses Emotion. React, React DOM and the root `react-is` override are aligned
on React 19.3.1 (`react-is` must match the React major for MUI). MUI's App Router
integration (`@mui/material-nextjs/v16-appRouter`) plus the shared ThemeProvider and
CssBaseline live in `apps/web/app/layout.tsx`; the theme is `apps/web/lib/theme.ts`.

## Getting started

Requires Node.js 22+ (`.nvmrc` pins 24; run `nvm use`).

```sh
npm ci
cp apps/web/.env.example apps/web/.env.local   # fill in Supabase URL + publishable key
npm run dev                                     # http://localhost:3000
```

Only the Supabase **publishable** (anon) key goes into `.env.local` — never the
service-role/secret key. For email confirmation links to work, add
`http://localhost:3000/auth/callback` to Supabase Auth → URL Configuration →
Redirect URLs.

## Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Next.js dev server |
| `npm run build` | Production build of `apps/web` |
| `npm run typecheck` | Strict `tsc` for `packages/shared` and `apps/web` |
| `npm test` | Vitest unit tests in `apps/web` |

Run `npm run start -w @property-saas/web` after a build to serve it.

## What the web app has today

- `/login`, `/signup`, logout, and `/auth/callback` (email confirmation) on Supabase Auth.
- `proxy.ts` refreshes the session cookie and redirects signed-out users to `/login`.
- `/properties`: read-only list from Supabase, scoped to the user's organization by RLS.
- Organization onboarding and Property CRUD follow the Week 1 plan
  (`docs/plans/week-01-implementation.md`).
