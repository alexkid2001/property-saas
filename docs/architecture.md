# Architecture

## Overview

Multi-tenant property management and renovation SaaS. A single organization (company) manages
multiple properties. Each property can have multiple renovation projects. Projects contain Kanban
tasks. Employees belong to an organization and are assigned roles that gate what they can see and do.

---

## Monorepo Layout

```
/
├── apps/
│   └── web/                  # Next.js app (App Router)
├── packages/
│   └── shared/               # Shared TypeScript types, Zod schemas, constants
└── docs/
```

All business-critical types live in `packages/shared` so the web app and any future
service/Edge Function share a single source of truth with no duplication.

---

## Tech Stack

| Layer | Choice | Reason |
|---|---|---|
| Frontend | Next.js 16 (App Router) + React 19 | SSR, server actions, file-based routing |
| Language | TypeScript (strict) | Type safety across front and back |
| Database | Supabase (PostgreSQL) | Managed Postgres, Auth, Storage, RLS |
| Auth | Supabase Auth | JWT sessions, social logins, MFA-ready |
| File storage | Supabase Storage | Buckets with RLS policies |
| UI and styling | Material UI (MUI) + Emotion | Default React components, accessible interactions, theme and `sx` styling |
| State | React Server Components + SWR/React Query | Minimal client state |
| Validation | Zod | Runtime + compile-time safety |
| Tests | Vitest + React Testing Library | Unit and component tests |

---

## Domain Model

### Multi-tenancy

Every data row belongs to an `organization`. Row-Level Security (RLS) on every table enforces this.
A user may belong to multiple organizations (e.g. a contractor working for two companies).

```
organizations
  └── organization_members  (user ↔ org, with role: owner · manager · worker · viewer)
        └── properties
              ├── property_members  (viewer/scoped access to one property)
              └── projects
                    ├── kanban_columns  (fixed 5, auto-seeded)
                    └── tasks
                          ├── task_assignees
                          └── task_comments
photos          (polymorphic: property | project | task)
time_entries    (employee × task)
gps_events      (employee × property)
```

---

## Database Schema

### `organizations`
| Column | Type | Notes |
|---|---|---|
| id | uuid PK | |
| name | text | Company name |
| slug | text UNIQUE | URL-safe identifier |
| created_at | timestamptz | |

### `organization_members`
| Column | Type | Notes |
|---|---|---|
| id | uuid PK | |
| organization_id | uuid FK → organizations | |
| user_id | uuid FK → auth.users | |
| role | enum | `owner` · `manager` · `worker` · `viewer` |
| created_at | timestamptz | |

> **RLS hook:** `auth.uid() = user_id` scopes all queries to the current user's orgs.

### `property_members`
| Column | Type | Notes |
|---|---|---|
| id | uuid PK | |
| organization_id | uuid FK → organizations | |
| property_id | uuid FK → properties | |
| user_id | uuid FK → auth.users | |
| created_at | timestamptz | |

> Grants a `viewer` (or any non-admin role) access to a specific property. `owner`/`manager` have
> implicit access to every property in their org and never need a row here.

### `properties`
| Column | Type | Notes |
|---|---|---|
| id | uuid PK | |
| organization_id | uuid FK | |
| name | text | Display name |
| address | text | Full street address |
| city | text | |
| country | text | |
| lat | numeric(10,7) | Optional — for GPS reference |
| lng | numeric(10,7) | Optional |
| notes | text | |
| created_at | timestamptz | |
| updated_at | timestamptz | |

### `projects`
| Column | Type | Notes |
|---|---|---|
| id | uuid PK | |
| organization_id | uuid FK | |
| property_id | uuid FK → properties | |
| name | text | |
| description | text | |
| status | enum | `planning` · `active` · `on_hold` · `done` |
| start_date | date | |
| end_date | date | |
| budget_cents | bigint | Stored in cents, displayed as currency |
| created_by | uuid FK → auth.users | |
| created_at | timestamptz | |
| updated_at | timestamptz | |

### `kanban_columns`
| Column | Type | Notes |
|---|---|---|
| id | uuid PK | |
| project_id | uuid FK → projects | |
| key | enum | `backlog` · `todo` · `in_progress` · `blocked` · `done` — stable identifier business logic reasons about |
| name | text | e.g. "To Do", "In Progress", "Done" — editable label, not used for logic |
| position | integer | Display order |
| color | text | Hex color for UI |

> MVP fixes the workflow to these 5 columns (`docs/prd.md` §4): a trigger seeds them automatically
> on project creation and no column create/rename/delete API is exposed. `key` exists so the
> customizable-columns feature can be added later without touching business logic that depends on
> `done`/`blocked` semantics.

### `tasks`
| Column | Type | Notes |
|---|---|---|
| id | uuid PK | |
| project_id | uuid FK → projects | |
| column_id | uuid FK → kanban_columns | |
| title | text | |
| description | text | |
| priority | enum | `low` · `medium` · `high` · `urgent` |
| position | numeric | Fractional indexing for drag-and-drop |
| due_date | date | |
| estimated_hours | numeric(6,2) | |
| blocked_reason | text | Set when moved to the `blocked` column (`docs/prd.md` US-05) |
| completed_at | timestamptz | Stamped/cleared by a trigger when `column_id` enters/leaves the `done` column |
| archived_at | timestamptz | Soft delete only — tasks are never hard-deleted (`docs/prd.md` 10.9) |
| created_by | uuid FK → auth.users | |
| created_at | timestamptz | |
| updated_at | timestamptz | |

### `task_assignees`
| Column | Type | Notes |
|---|---|---|
| task_id | uuid FK → tasks | |
| user_id | uuid FK → auth.users | |
| PRIMARY KEY | (task_id, user_id) | |

> Schema supports many-to-many; MVP server actions enforce at most one assignee per task.

### `task_comments`
| Column | Type | Notes |
|---|---|---|
| id | uuid PK | |
| task_id | uuid FK → tasks | |
| author_id | uuid FK → auth.users | |
| body | text | |
| created_at | timestamptz | |

> Immutable communication trail — no edit; author or `owner`/`manager` may delete.

### `photos`
| Column | Type | Notes |
|---|---|---|
| id | uuid PK | |
| organization_id | uuid FK | |
| storage_path | text | Supabase Storage object key |
| entity_type | enum | `property` · `project` · `task` |
| entity_id | uuid | FK resolved by entity_type |
| uploaded_by | uuid FK → auth.users | |
| caption | text | |
| taken_at | timestamptz | EXIF date when available |
| created_at | timestamptz | |

> Storage bucket: `photos`. Bucket policy: authenticated read within same org, write for `manager`+.

### `time_entries`
| Column | Type | Notes |
|---|---|---|
| id | uuid PK | |
| organization_id | uuid FK | |
| user_id | uuid FK → auth.users | |
| task_id | uuid FK → tasks | Optional — free-form entries allowed |
| project_id | uuid FK → projects | Denormalized for fast reporting |
| started_at | timestamptz | |
| ended_at | timestamptz | Null while timer is running |
| duration_seconds | integer | Computed on close; indexed for reports |
| notes | text | |
| created_at | timestamptz | |

### `gps_events`
| Column | Type | Notes |
|---|---|---|
| id | uuid PK | |
| organization_id | uuid FK | |
| user_id | uuid FK → auth.users | |
| property_id | uuid FK → properties | |
| event_type | enum | `check_in` · `check_out` |
| lat | numeric(10,7) | |
| lng | numeric(10,7) | |
| accuracy_meters | numeric(6,1) | |
| occurred_at | timestamptz | Device timestamp |
| created_at | timestamptz | Server timestamp |

---

## Roles & Permissions

| Action | owner | manager | worker | viewer |
|---|:---:|:---:|:---:|:---:|
| Manage org settings | ✓ | | | |
| Invite / remove members | ✓ | | | |
| Create / archive properties | ✓ | ✓ | | |
| Create / edit / delete projects | ✓ | ✓ | | |
| Create / edit tasks | ✓ | ✓ | | |
| Move tasks (Kanban) / change status | ✓ | ✓ | own assigned only | |
| Comment on tasks | ✓ | ✓ | own assigned only | |
| Upload photos | ✓ | ✓ | ✓ | |
| Delete photos | ✓ | ✓ (own) | own only | |
| View Kanban / task details | ✓ | ✓ | own assigned only | scoped properties only |
| Log time | ✓ | ✓ | ✓ | |
| Edit others' time | ✓ | ✓ | | |
| GPS check-in/out | ✓ | ✓ | ✓ | |
| View all GPS events | ✓ | ✓ | own only | |
| View reports | ✓ | ✓ | | |

`viewer` has no org-wide task/property access by default — it's granted per property via
`property_members`. `owner`/`manager` implicitly have access to every property in their org.

Enforced at two layers:
1. **Supabase RLS policies** — database-level, cannot be bypassed from client.
2. **Next.js server actions / API routes** — secondary guard for complex mutations, including
   field-level restrictions RLS can't express (e.g. a worker may change a task's status/blocked
   reason on an assigned task, but not its title, priority, or assignee).

---

## Application Structure (`apps/web`)

```
apps/web/
├── app/
│   ├── (auth)/               # Login, signup, password reset
│   ├── auth/callback/        # Email-confirmation PKCE code exchange
│   ├── (app)/
│   │   ├── layout.tsx        # Auth guard + org context
│   │   ├── dashboard/
│   │   ├── properties/
│   │   │   ├── page.tsx      # Property list
│   │   │   └── [id]/
│   │   │       ├── page.tsx  # Property detail + projects
│   │   │       └── photos/
│   │   ├── projects/
│   │   │   └── [id]/
│   │   │       ├── page.tsx  # Kanban board
│   │   │       └── photos/
│   │   ├── employees/
│   │   ├── time/             # Time tracking
│   │   ├── gps/              # GPS log (manager view)
│   │   └── settings/
│   └── api/
│       └── ...               # Thin wrappers only; prefer server actions
├── components/
│   ├── ui/                   # App-specific compositions of MUI components
│   ├── properties/
│   ├── projects/
│   ├── kanban/
│   ├── photos/
│   ├── time/
│   └── gps/
├── lib/
│   ├── supabase/
│   │   ├── client.ts         # Browser client (anon key only)
│   │   ├── server.ts         # Cookie-scoped session client (publishable key; RLS applies)
│   │   └── proxy.ts          # Session refresh used by proxy.ts
│   ├── auth/                 # Current-user helper, redirect rules
│   ├── actions/              # Next.js server actions
│   └── queries/              # Typed Supabase query helpers
└── proxy.ts                  # Session refresh + auth redirect guard (Next 16's renamed middleware)
```

---

## Key Technical Decisions

### Fractional indexing for Kanban
Tasks use a `numeric` position column with fractional indexing (e.g. midpoint between neighbors).
This avoids rewriting all sibling positions on every drag-drop, making it safe for concurrent edits.

### Polymorphic photos via `entity_type` + `entity_id`
Avoids three separate photo join tables while keeping foreign-key-like semantics. The trade-off is
that Postgres cannot enforce a FK on `entity_id` directly; integrity is enforced at the application
layer in server actions.

### `enforce_task_invariants` trigger (tasks table)
RLS policies can only compare a row's *new* values, not old vs. new, so three cross-cutting task
rules that depend on both are enforced by a `BEFORE INSERT OR UPDATE` trigger instead of a policy:
moving a task to a different project is blocked unless the caller is `owner`/`manager` **and** the
target project is in the same organization (closes a cross-tenant reparenting hole); `column_id`
must belong to the task's own `project_id`; and `blocked_reason` is required whenever a task enters
the `blocked` column (`docs/prd.md` US-05). The function is `SECURITY DEFINER` with `EXECUTE`
revoked from `anon`/`authenticated` — it only ever runs as a trigger.

### GPS accuracy threshold
Check-ins are accepted from the client but flagged (`accuracy_meters > 50`) for manager review.
The server never trusts coordinates for access control — location is informational only.

### Time entry "open timer"
A running timer is a `time_entries` row with `ended_at = NULL`. Only one open entry per user is
allowed (enforced by a partial unique index). Closing the timer sets `ended_at` and computes
`duration_seconds`.

### Storage paths
```
photos/{organization_id}/{entity_type}/{entity_id}/{uuid}.{ext}
```
Bucket RLS checks `organization_id` from the path prefix against the user's org membership.

---

## Security Checklist

- [x] No service-role key in `apps/web`; server and browser clients both use the publishable key
      so RLS always applies. Add a separate server-only admin client only when a real need appears.
- [x] Publishable (anon) key only in browser client
- [ ] All tables have RLS enabled
- [ ] `organization_id` column on every tenant-scoped table
- [ ] Input validation via Zod in all server actions
- [ ] No direct SQL from the client
- [ ] Storage bucket is not public; signed URLs for photo access
