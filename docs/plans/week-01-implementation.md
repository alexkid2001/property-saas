# Week 1 — Technical Implementation Plan

**Status:** In progress — tasks 0, 3 and 4 done (app scaffold, Supabase clients + route guard, auth
pages). Note: Next.js 16 renamed `middleware.ts` to `proxy.ts`; references below to `middleware.ts` mean
`apps/web/proxy.ts`. The guard currently handles authentication only; the no-organization redirect to
`/setup-organization` lands with task 5.
**Source spec:** `docs/product/week-01.md`
**Scope:** Authentication, User Profile, Organization (single-org-per-user), Property CRUD, and the
authorization/RLS foundation everything else in the product will inherit.

---

## 0. Response to 2026-08-30 architectural review

An external review flagged 4 CRITICAL + 3 IMPORTANT items. Verified each against the actual migrations
and this plan's own content rather than accepting on faith:

- **Service-role key in the request path, real RLS policies vs. `auth.uid() = user_id`** — both already
  false as concerns about *this plan*: no `service_role` reference exists anywhere in the repo (grep
  confirmed), §8 already forbids it, and §6's policies already use the `is_org_member`/`is_org_admin`
  helper functions, not a bare `auth.uid()` check. The reviewer was almost certainly reading
  `docs/architecture.md`'s stale shorthand describing a later-stage design — see conflict #8 below and
  the amended task 11.
- **Role enum, one-org-per-user** — already resolved by decisions #1–#2; no change.
- **Profile model, Property schema, out-of-scope tables** — already match spec; no change. Required
  Property fields already match spec §9.4 exactly, the unused `country`/`lat`/`lng` columns are
  deliberately kept (not dropped) to avoid churn ahead of the GPS module, and
  `property_members`/Projects/Kanban/Photos/Time/GPS were never in scope per §2.

Net effect on the plan: one new conflict-table row (#8) and a sharpened task 11. Everything else in this
document is unchanged from before the review.

---

## 1. Reconciling the spec against the current repo

This is not a greenfield repo. `docs/architecture.md` + `docs/prd.md` already describe a **later-stage**
product (Kanban module, `owner/manager/worker/viewer` roles, projects, tasks, photos, time tracking,
GPS), and `supabase/migrations/` already implements the tenancy + Kanban schema for that later stage
(8 migrations, last one `20260822010700`). `apps/web` only has a presentational `TaskCard` component —
no Next.js app, no auth, no data fetching wired up yet. `packages/shared` has Kanban-only types.

`docs/product/week-01.md` describes a **simpler, earlier** foundation: three roles
(`owner/admin/employee`), no projects/Kanban/photos, a different `properties` field set. Before writing
tasks, the conflicts below need explicit decisions so migration 1 doesn't get relitigated mid-build.

| # | Conflict | Decision | Rationale |
|---|---|---|---|
| 1 | Role enum: DB has `organization_role = owner\|manager\|worker\|viewer`; spec wants `owner\|admin\|employee`. | **Rename enum values**: `manager → admin`, `worker → employee`. Keep `viewer` defined but unused/unexposed. | The existing `is_org_admin()` helper already checks `role in ('owner','manager')` — after the rename it reads `role in ('owner','admin')`, which is *exactly* Week 1's "owner and admin have identical Property permissions" rule. Blast radius is one generated file (`packages/shared/src/types/database.ts`, regenerated anyway — grep confirms no hand-written code references `manager`/`worker`/`viewer`). Renaming now, before any real user/row exists, is far cheaper than living with a permanent Product-says-"Admin"/DB-says-"manager" mismatch. `viewer` is left in the enum (Postgres enum values are cheap to keep, expensive to remove) for the Kanban module to reclaim later — Week 1 simply never assigns or checks for it. |
| 2 | `docs/architecture.md` allows a user to belong to multiple organizations (`organization_members` is many-to-many by design). Week 1 BR-02 requires exactly one org per user. | Add `unique (user_id)` to `organization_members`. Reuse the table as-is otherwise. | Reuses the existing membership/role table and its RLS helpers unchanged instead of introducing a parallel `profiles.organization_id` column that could drift from it. The constraint is additive and non-destructive to drop later when multi-org ships. |
| 3 | No `user_profiles`/`profiles` table exists; nothing stores `full_name`. | Add a new `profiles` table (`id = auth.users.id`, `full_name`). `organization_id`/`role` are **not** duplicated onto it — the "current user" API composes `profiles` + `organization_members` + `organizations` into one DTO. | Avoids a second source of truth for org/role (spec §9.2 lists them as conceptual attributes of the User Profile, not necessarily physical columns — the API response is free to synthesize them). |
| 4 | `properties` table has no `DELETE` RLS policy at all (confirmed by grep — only `properties_select`/`_insert`/`_update` exist across all 8 migrations; only `projects` got a delete policy in the review-fixes migration). | Add `properties_delete` policy. This is a plain pre-existing gap, not a spec conflict — PROPERTY-US-05 can't ship without it. | — |
| 5 | `properties` columns are `address/city/country/lat/lng`; spec wants `address_line/city/region/postal_code`, no country/geo. | Rename `address → address_line`; add `region`, `postal_code` (all `not null`, table is currently empty in every environment so no backfill is needed). Leave `country`, `lat`, `lng` as nullable, unused-by-Week-1 columns rather than dropping them. | Dropping/re-adding `lat`/`lng` later would fight the GPS module architecture.md already designs around `properties` as a location reference. Renaming `address` costs nothing since no data exists yet; keeping a second unused address column would be exactly the kind of cruft CLAUDE.md's "no unnecessary abstraction" rule warns against. |
| 6 | `apps/api/` exists and is empty; not mentioned in either doc. | Leave untouched. Week 1 backend logic lives in Next.js Server Actions in `apps/web`, per `docs/architecture.md`'s stated preference and the prior Kanban plan's same conclusion. Flag again for the user to delete or repurpose. | Consistent with the earlier `docs/kanban-implementation-plan.md` decision — not re-litigating it. |
| 7 | `apps/web` has no Next.js app at all yet (no `app/`, no `next.config`; `package.json` only depends on `react`). Kanban plan assumed scaffolding existed. | Task 0 below bootstraps the app and installs the stack `docs/architecture.md` specifies (Next.js, `@supabase/ssr` + `@supabase/supabase-js`, Zod, MUI + Emotion, Vitest + RTL). | Nothing to build on top of otherwise. |
| 8 | `docs/architecture.md`'s Application Structure section describes `lib/supabase/server.ts` as "Server client (service role — NEVER imported client-side)", implying a service-role client is the norm. Week 1 has no operation that legitimately needs to bypass RLS. | Week 1's `lib/supabase/server.ts` is the cookie-scoped session client only (§8) — no service-role key touches `apps/web` in this phase. `docs/architecture.md`'s line gets corrected in task 11, not left as a stale comment implying a pattern Week 1 doesn't follow. | A service-role key sitting unused (or worse, actually wired in) is a live footgun and directly against CLAUDE.md's secret-handling rules in spirit; nothing in Week 1's scope needs it, so it shouldn't exist server-side until a genuine admin/background-job need proves otherwise. |

Everything below assumes decisions 1–8.

---

## 2. Database entities

| Entity | Table | New or existing |
|---|---|---|
| Auth identity | `auth.users` (Supabase-managed) | existing |
| User Profile | `public.profiles` | **new** |
| Organization | `public.organizations` | existing (reused as-is) |
| Membership + Role | `public.organization_members` | existing (enum renamed, `unique(user_id)` added) |
| Property | `public.properties` | existing (columns adjusted) |

No other tables are needed for Week 1. `projects`, `kanban_columns`, `tasks`, `task_assignees`,
`task_comments`, `photos`, `property_members`, `time_entries`, `gps_events` already exist in the DB for
the later Kanban/photos/time/GPS modules — Week 1 does not touch, query, or expose them.

### `profiles` (new)
| Column | Type | Notes |
|---|---|---|
| id | uuid PK, FK → auth.users(id) on delete cascade | same id as the auth user, not a separate uuid |
| full_name | text not null default '' | required at signup, editable |
| created_at | timestamptz not null default now() | |
| updated_at | timestamptz not null default now() | trigger-maintained, reuse existing `set_updated_at()` |

### `organizations` (existing, unchanged)
`id`, `name`, `slug` (server-generated, not user-facing in Week 1), `created_at`.

### `organization_members` (existing, altered)
`id`, `organization_id`, `user_id`, `role organization_role` (enum values renamed to
`owner|admin|employee`, `viewer` reserved/unused), `created_at`, plus new `unique (user_id)`.

### `properties` (existing, altered)
| Column | Type | Notes |
|---|---|---|
| id | uuid PK | existing |
| organization_id | uuid FK → organizations | existing |
| name | text not null | existing, max 150 enforced in Zod |
| address_line | text not null | renamed from `address`, max 200 |
| city | text not null | existing column, now `not null`, max 100 |
| region | text not null | **new**, max 100 |
| postal_code | text not null | **new**, max 20 |
| notes | text | existing, nullable, max 2000 |
| country, lat, lng | text/numeric | existing, nullable, **unused by Week 1 API** |
| created_at, updated_at | timestamptz | existing |

---

## 3. Relationships

```
auth.users (Supabase Auth)
    | 1:1
    v
profiles                     organizations
    |                             ^ 1
    |                             |
    | user_id (max 1 row)         | organization_id
    +------> organization_members-+
                    |
                    | role: owner | admin | employee
                    |
                    v (organization_id)
                properties
```

- One `auth.users` row ↔ exactly one `profiles` row (1:1, created by trigger at signup).
- One `auth.users` row ↔ at most one `organization_members` row (enforced by `unique(user_id)`) →
  one Organization, one role.
- One `organizations` row ↔ many `properties` rows.
- `profiles` never stores `organization_id`/`role` directly — always read through
  `organization_members`.

---

## 4. Authentication flow

Supabase Auth (email + password) handles credential storage/verification directly — Week 1 does not
implement custom password logic, matching `docs/architecture.md`'s stated auth choice and spec §24
("password complexity ... relies on the auth provider's defaults").

1. **Sign Up** (`/signup`) — client calls `supabase.auth.signUp({ email, password, options: { data: { full_name } } })`.
   A `handle_new_user()` trigger on `auth.users` (AFTER INSERT, `security definer`) inserts the matching
   `profiles` row, reading `full_name` out of `raw_user_meta_data`. This keeps "user exists but has no
   profile" structurally impossible, mirroring how §21 requires org-creation to be atomic.
2. **Login** (`/login`) — `supabase.auth.signInWithPassword`. Supabase issues a JWT session stored in
   cookies via `@supabase/ssr` so both Server Components and Server Actions can read it.
3. **Get current user** — a server-side helper (`lib/auth/current-user.ts`) reads the session, then
   joins `profiles` + `organization_members` + `organizations` into one DTO:
   `{ id, email, fullName, organization: { id, name } | null, role: 'owner'|'admin'|'employee' | null }`.
   `organization`/`role` are `null` when onboarding is incomplete — this is what drives the
   Organization Setup redirect.
4. **Logout** — `supabase.auth.signOut()`, clears the session cookie.
5. **Route protection** — `middleware.ts` redirects unauthenticated requests to `/protected/*` paths
   (`/properties`, `/properties/*`, `/profile`) to `/login`; redirects authenticated-but-no-org users to
   `/setup-organization`; redirects authenticated-with-org users away from `/setup-organization` and
   `/login`/`/signup`. Middleware is a UX convenience only — see §5 for why it isn't the security
   boundary.

---

## 5. Authorization model

Three roles, flat, no hierarchy config, matching spec BR-04 exactly:

| Action | owner | admin | employee |
|---|:---:|:---:|:---:|
| View own profile / edit own name | ✓ | ✓ | ✓ |
| View organization (name + own role) | ✓ | ✓ | ✓ |
| View property list / details | ✓ | ✓ | ✓ |
| Create / edit / delete property | ✓ | ✓ | — |
| Create organization | only if no current org | — | — |

Every protected action is evaluated in this order (spec §26), and **both** layers below must agree —
neither is sufficient alone:

1. Authenticated? → session check in middleware + Server Action.
2. Has a profile? → guaranteed by the signup trigger; Server Actions still treat a missing profile as
   an error rather than assuming it.
3. Belongs to an organization? → `organization_members` row exists.
4. Does the entity belong to that organization? → RLS `organization_id` match.
5. Does the role permit the action? → RLS role check (and Server Action mirrors it for a clean 403
   instead of a generic Postgres RLS error).

Frontend hides Create/Edit/Delete affordances for `employee`, but that is UX only — see the RLS
policies below for the actual enforcement, which is what Scenario 2/3/4 in the spec test against.

---

## 6. Supabase RLS strategy

RLS is the primary, non-bypassable enforcement layer (`docs/architecture.md`'s existing two-layer model:
RLS first, Server Actions second). Reuses the existing `security definer` helper pattern already in
`supabase/migrations/20260822010000_baseline_tenancy.sql` — no new helper *shape* is introduced, just
consumers of the renamed enum.

**`profiles`**
```sql
alter table profiles enable row level security;

create policy profiles_select on profiles
  for select using (id = auth.uid());

create policy profiles_update on profiles
  for update using (id = auth.uid()) with check (id = auth.uid());
```
No insert policy: rows are only ever created by the `security definer` signup trigger. Column-level
restriction (spec §20 — client must not change `role`/`organization_id`/`email` via this endpoint) is
structural, not policy-based: `profiles` simply has no such columns, so there is nothing to leak through.

**`organizations`** — unchanged existing policies (`is_org_member` for select, `is_org_owner` for
update). Week 1 never calls the update path (no org-edit UI), but leaving it is harmless and forward
compatible.

**`organization_members`** — unchanged existing policies, plus the new `unique(user_id)` constraint.
Week 1 never inserts directly against this table from the client; the only insert path is the
`create_organization()` RPC below (`security definer`, bypasses the owner-only insert policy
intentionally — that policy exists for *future* invite flows, not org self-creation).

**`create_organization` RPC (new)** — the atomic "create org + become owner" operation §21 requires:
```sql
create or replace function public.create_organization(p_name text)
returns organizations
language plpgsql
security definer
set search_path = public
as $$
declare
  v_org organizations;
begin
  if exists (select 1 from organization_members where user_id = auth.uid()) then
    raise exception 'user already belongs to an organization';
  end if;

  insert into organizations (name, slug)
  values (
    trim(p_name),
    lower(regexp_replace(trim(p_name), '[^a-zA-Z0-9]+', '-', 'g')) || '-' || substr(gen_random_uuid()::text, 1, 8)
  )
  returning * into v_org;

  insert into organization_members (organization_id, user_id, role)
  values (v_org.id, auth.uid(), 'owner');

  return v_org;
end;
$$;

revoke execute on function public.create_organization(text) from public, anon;
grant execute on function public.create_organization(text) to authenticated;
```
Being a single `plpgsql` function body, both inserts commit or roll back together — the "org exists but
user has no role" state the spec forbids is not reachable.

**`properties`**
```sql
create policy properties_select on properties      -- existing, unchanged
  for select using (public.is_org_member(organization_id));

create policy properties_insert on properties      -- existing, unchanged
  for insert with check (public.is_org_admin(organization_id));

create policy properties_update on properties      -- existing, unchanged
  for update using (public.is_org_admin(organization_id));

create policy properties_delete on properties       -- NEW
  for delete using (public.is_org_admin(organization_id));
```
`organization_id` is never accepted from the client on insert/update — Server Actions derive it from
the current user's membership row before calling Supabase, and RLS would reject a mismatched value
regardless (closing spec Scenario 4). A cross-org `GET`/`PATCH`/`DELETE` by id returns zero rows under
RLS, which Server Actions translate to `404` rather than `403` (spec §25 — don't reveal existence).

---

## 7. Frontend routes

Next.js App Router, three route groups (mirrors `docs/architecture.md`'s existing convention, minus the
modules Week 1 doesn't build):

```
app/
├── (auth)/
│   ├── login/page.tsx
│   └── signup/page.tsx
├── (onboarding)/
│   └── setup-organization/page.tsx
├── (app)/
│   ├── layout.tsx            # session + org guard, nav (Properties / Profile / Logout only)
│   ├── properties/
│   │   ├── page.tsx          # list
│   │   ├── new/page.tsx      # owner/admin only
│   │   └── [id]/
│   │       ├── page.tsx      # details
│   │       └── edit/page.tsx # owner/admin only
│   └── profile/page.tsx
└── middleware.ts
```

No `dashboard/`, `employees/`, `time/`, `gps/`, `settings/` — spec §17 explicitly forbids nav entries for
unbuilt modules, and CLAUDE.md/spec §30 forbid speculative structure.

---

## 8. Backend / server responsibilities

All mutation and cross-table read logic lives in Server Actions (`apps/web/lib/actions/`), not client-side
Supabase calls directly against tables — this is where the second authorization layer (§5) and Zod
validation (§10) run before RLS is ever hit, so users get a real error message instead of a raw Postgres
rejection.

```
lib/
├── supabase/
│   ├── client.ts          # browser client, anon key only
│   └── server.ts          # server client, cookie-based session (NOT service role — RLS must apply)
├── auth/
│   └── current-user.ts    # session + profile + membership + org join → CurrentUser DTO
└── actions/
    ├── auth.ts             # signUp, login, logout wrappers
    ├── organizations.ts    # createOrganization (calls the RPC)
    ├── profile.ts          # getProfile, updateFullName
    └── properties.ts       # list, get, create, update, remove
```

`lib/supabase/server.ts` deliberately never uses the service-role key — Week 1 has no operation that
legitimately needs to bypass RLS, and using the anon/session-scoped client end-to-end means a bug in a
Server Action can't accidentally leak cross-tenant data the way a service-role client could.

---

## 9. Folder / module structure

```
apps/web/
├── app/                     # routes, per §7
├── components/
│   ├── ui/                  # Button, Input, FormField, etc.
│   ├── properties/          # PropertyForm, PropertyListItem, PropertyEmptyState
│   └── kanban/               # existing, untouched
├── lib/                     # per §8
└── middleware.ts

packages/shared/src/
├── property/
│   ├── schema.ts             # Zod schema + inferred types
│   └── index.ts
├── organization/
│   └── schema.ts
├── profile/
│   └── schema.ts
├── types/
│   └── database.ts           # regenerated via mcp__supabase__generate_typescript_types after each migration
└── index.ts                  # barrel export, existing pattern

supabase/migrations/
└── (new, dated migrations — see §12)
```

Follows the existing `packages/shared/src/task/` precedent (one folder per domain concept, schema +
pure functions colocated) rather than inventing a new organizational convention.

---

## 10. Validation strategy

Two layers, backend authoritative (spec §24 is explicit that this is non-negotiable):

1. **Zod schemas in `packages/shared`** — single source of truth, imported by both the Server Action
   (authoritative) and the client form (fast feedback). Matches `docs/architecture.md`'s existing choice
   of Zod and avoids validation-rule drift between client and server.
   - `propertySchema`: `name`/`addressLine` 1–150/1–200 chars trimmed, `city`/`region` 1–100 trimmed,
     `postalCode` 1–20 trimmed, `notes` optional ≤2000. Whitespace-only strings fail the trimmed
     min-length check automatically.
   - `organizationNameSchema`: 1–150 trimmed.
   - `fullNameSchema`: 1–150 trimmed.
2. **Database constraints** — `not null` on every required column (§2/§6). No `CHECK` length
   constraints in SQL: the app never bypasses Server Actions, so Zod is the enforcement point and a
   second, easy-to-drift copy of the same limits in SQL isn't worth the maintenance cost at this stage.

Server Actions return a stable shape on failure —
`{ code: 'VALIDATION_ERROR' | 'UNAUTHORIZED' | 'FORBIDDEN' | 'NOT_FOUND', message, fieldErrors? }` —
so the frontend never parses free-text error strings (spec §23).

---

## 11. Testing strategy

Vitest + React Testing Library, per `docs/architecture.md`.

- **Unit — `packages/shared`**: Zod schemas (valid/invalid/whitespace/max-length boundary cases per
  the limits table in spec §15).
- **Integration — RLS, against the local Supabase stack** (`supabase start`): the actual release-blocking
  layer, so it gets real tests, not mocks. Directly encodes spec §31's five scenarios:
  1. New company: signup → create org → become owner → CRUD a property → logout/login → property
     persists.
  2. Employee is read-only (list/view succeed; create/edit/delete return `403`/are rejected by RLS).
  3. Cross-org access: Owner A against Property B → not found for all of get/update/delete/list.
  4. Manipulated `organization_id` in a create/update payload is ignored/rejected, property stays in
     the original org.
  5. User with no org hitting `/properties` is redirected to `/setup-organization`.
  Seed fixtures create one `admin` and one `employee` test account per test org directly via SQL
  (`organization_members` insert), since Week 1 has no UI to create them (BR-05).
- **Component**: `PropertyForm` validation display, `PropertyListItem` empty-state rendering, nav
  showing exactly `Properties / Profile / Logout` and nothing else (regression guard for spec §17).
- Out of scope for Week 1: e2e/browser automation — the RLS integration suite plus a manual pass
  through Scenario 1–5 in a browser is proportionate to MVP stage.

---

## 12. Implementation order

Each task is independently reviewable and shippable as its own PR, in dependency order.

0. **App scaffold** — add Next.js, `@supabase/supabase-js` + `@supabase/ssr`, Zod, MUI + Emotion, Vitest +
   RTL to `apps/web`; minimal `app/layout.tsx` + root page; no business logic. *(Prerequisite — nothing
   below can land without it.)*
1. **Migration: Week 1 schema** — enum rename (`manager→admin`, `worker→employee`), `profiles` table +
   signup trigger, `organization_members` `unique(user_id)`, `properties` column changes,
   `properties_delete` policy, `create_organization` RPC. One migration file, matches decisions in §1.
   Regenerate `packages/shared/src/types/database.ts`.
2. **Zod schemas** in `packages/shared` (`property`, `organization`, `profile`) + unit tests.
3. **Supabase client setup** — `lib/supabase/client.ts`, `lib/supabase/server.ts`, `middleware.ts` (auth
   + org redirect logic only, no UI yet).
4. **Auth pages** — `/signup`, `/login`, logout action. Manual + component tests for form validation
   states.
5. **Current-user helper + `/setup-organization`** — `lib/auth/current-user.ts`, the onboarding page,
   `createOrganization` action. Closes spec Scenario 5.
6. **`/profile` page** — view + edit full name.
7. **Property Server Actions** — `list/get/create/update/remove`, each enforcing role server-side ahead
   of RLS, mapped to the stable error shape from §10.
8. **`/properties` list page** — loading/empty/error states, Create CTA gated on role.
9. **`/properties/new` + `/properties/:id` + `/properties/:id/edit`** — forms, delete confirmation.
10. **RLS integration test suite** — all five §31 scenarios, run against local Supabase. *(Written
    alongside 1–9 in practice, called out separately because it's the release gate, not a nice-to-have.)*
11. **Docs pass** — update `docs/architecture.md`'s schema section to reflect the renamed enum and new
    `profiles`/`properties` columns; also correct its `lib/supabase/server.ts` description (currently
    says "service role") to match the session-scoped client Week 1 actually ships (conflict #8), and
    tighten its "`auth.uid() = user_id` scopes all queries" shorthand to reflect the real
    `is_org_member`/`is_org_admin` helper-based policies already in use (CLAUDE.md: "always update docs
    when architecture changes").

---

## 13. Risks and architectural decisions

- **Enum rename is a one-way door once real data exists.** Safe today because every environment's
  `organization_members`/`properties` tables are empty pre-launch — confirmed by inspecting the
  migrations rather than assumed. If this plan is picked up later than expected and seed/demo data has
  since been added to a shared environment, re-check this before running task 1.
- **`viewer` role is dormant, not removed.** Nothing in Week 1 assigns or checks it, but it still exists
  in the enum and in `property_members`'s design. Low risk (unused code paths, not exposed), but worth
  knowing it's there so it isn't "rediscovered" as an inconsistency later.
- **`profiles` composing `organization_id`/`role` at read time instead of storing them** trades a
  slightly more complex "current user" query for eliminating a whole class of drift bugs (profile says
  one org, membership says another). Correct tradeoff at this scale; revisit only if that join becomes
  a measured performance problem, which is extremely unlikely at Week-1 data volumes.
- **`create_organization` as a `security definer` Postgres function** rather than a Server Action doing
  two plain inserts. Chosen because it's the only way to get true transactional atomicity for
  "org + owner-membership" against Postgres from serverless Server Actions without a more complex
  distributed-transaction pattern — and it's a small, auditable, single-purpose function, not the start
  of a "generic RPC layer."
- **No service-role Supabase client anywhere in Week 1.** Deliberate: removes an entire category of
  "RLS was bypassed by accident" risk. Revisit only if a genuine admin/background-job need shows up
  later (none exists in Week 1 scope).
- **`apps/api/` stays empty and unaddressed again.** Second plan in a row to flag this without
  resolving it — worth the user explicitly deciding to delete it or state its purpose so it stops
  showing up as an open question in every future plan.
- **Out-of-scope modules' tables already exist in the DB.** `projects`/`tasks`/`photos`/etc. are inert
  for Week 1 but present. No Week 1 code references them, and RLS on those tables is unaffected by
  anything in this plan, so this is a non-issue for isolation/security — noted only so it isn't mistaken
  for scope creep during review.
