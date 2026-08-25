# Kanban Module — Technical Implementation Plan

**Status:** Draft — no code written yet
**Scope:** Kanban board + task lifecycle only. Assumes `organizations`, `organization_members`,
`properties`, and `projects` already exist (or are stood up in a prerequisite PR) per
`docs/architecture.md`. This plan does not build those.

---

## 1. Reconciling PRD vs. architecture.md

`docs/prd.md` and `docs/architecture.md` disagree on three points. Decisions below (confirmed):

| Topic | PRD | architecture.md | Decision |
|---|---|---|---|
| Task hierarchy | Property → optional Unit/Area → Task, no "project" | Property → Project → Task | **Project-scoped**, as architecture.md. Unit/Area dropped from MVP scope. |
| Columns | Fixed status, explicitly no customizable columns | `kanban_columns` table, customizable | **Keep the table**, seed 5 fixed rows per project, no CRUD exposed. Reuses the already-documented fractional-position design. |
| Roles | owner / manager / worker / **viewer**, property-level access | owner / manager / worker only | **Add `viewer`** to the role enum + new `property_members` table for per-property scoping. |

Additional gaps found while reading both docs, resolved here so the schema in commit 1 is final:

- **`blocked_reason`**: PRD requires capturing a reason on transition to BLOCKED (US-05). Not in architecture.md's `tasks` table. Add `blocked_reason text` (nullable).
- **`completed_at` / reopen**: PRD requires `completed_at` set on DONE and cleared on reopen (US-06, 10.8). Add `completed_at timestamptz` (nullable) to `tasks`.
- **Soft delete**: PRD requires archiving, not hard delete (10.9). Add `archived_at timestamptz` (nullable) to `tasks`.
- **Column identity vs. label**: business rules (e.g. "DONE sets completed_at", "only Owner/Manager may reopen from DONE") shouldn't depend on matching the display `name` string. Add a `key` enum (`backlog | todo | in_progress | blocked | done`) on `kanban_columns`, distinct from the editable-later `name`.
- **Assignee cardinality**: architecture.md's `task_assignees` is many-to-many; PRD's card mock shows a single assignee. Keep the join table (forward-compatible), but enforce **at most one row per task** in the server action layer for MVP. Card/UI treats it as single `assignee | null`.
- **Overdue**: computed, never stored — both docs agree (`due_date < today AND column.key != 'done'`).
- **`apps/api`**: the repo has an empty `apps/api/` directory not mentioned in architecture.md. Out of scope — this plan builds the API as Next.js server actions in `apps/web` per architecture.md. Flag for the user to clarify or remove later.

Commit 1 includes a small `docs/architecture.md` update reflecting these schema additions, per the project rule to update docs when architecture changes.

---

## 2. Target schema (net new / changed tables)

```
organization_members.role: owner | manager | worker | viewer   (was missing viewer)

property_members                          -- NEW
  id, organization_id, property_id, user_id, created_at
  UNIQUE (property_id, user_id)

kanban_columns                            -- existing table, adds `key`
  id, project_id, key (enum, NOT NULL), name, position, color

tasks                                     -- existing table, adds 3 columns
  ...(existing columns per architecture.md)...
  blocked_reason  text        NULL
  completed_at    timestamptz NULL
  archived_at     timestamptz NULL

task_assignees                            -- existing, app-layer max-1 constraint for MVP
task_comments                             -- NEW (in PRD, missing from architecture.md tables list)
  id, task_id, author_id, body, created_at
photos                                    -- existing, entity_type already supports 'task'
```

RLS/permission model:
- `owner`: full access, all properties in org.
- `manager`: full CRUD on tasks/columns/comments/photos, scoped to properties they're in `property_members` for (or all, if org convention is "manager sees all" — confirm during commit 1 with a seed default of all-properties for existing managers).
- `worker`: can view/update status only on tasks they're assigned to (via `task_assignees`); can comment and upload photos on those tasks; cannot create/delete/assign/reprioritize.
- `viewer`: read-only, scoped via `property_members`, no comments/photos/status changes.

Status-transition rules (enforced server-side, not just UI):
- Worker: `todo → in_progress → blocked → done`, and `blocked → in_progress`. No skipping, no reopening DONE.
- Manager/Owner: any transition, including `done → in_progress` (reopen, clears `completed_at`).
- Transition **into** `blocked` requires non-empty `blocked_reason` in the same request.

---

## 3. The 5 commits

### Commit 1 — Schema, RLS, and permission foundation
**Why first:** everything else depends on the final shape of the data and who can touch what.

- Migration: add `viewer` to `organization_members.role`.
- Migration: create `property_members`.
- Migration: create `kanban_columns.key` enum + backfill/seed function; add trigger `AFTER INSERT ON projects` that seeds the 5 fixed rows (backlog/todo/in_progress/blocked/done) with correct `position`.
- Migration: add `blocked_reason`, `completed_at`, `archived_at` to `tasks`.
- Migration: create `task_comments`.
- RLS policies for `tasks`, `kanban_columns`, `task_comments`, `task_assignees`, `property_members` per the model in §2.
- `mcp__supabase__generate_typescript_types` → commit generated types.
- Update `docs/architecture.md` with the schema deltas above.

No app code yet — this commit is pure schema + docs.

### Commit 2 — Shared domain layer (`packages/shared`)
**Why second:** both the server actions (commit 3) and UI (commits 4–5) need one source of truth for shapes and rules, per architecture.md's stated purpose of `packages/shared`.

- Zod schemas + inferred types: `Task`, `KanbanColumn`, `Priority`, `TaskComment`, create/update DTOs.
- Pure functions with unit tests (no I/O): `isOverdue(task, column)`, `canTransition(role, fromKey, toKey)`, `nextColumnRequiresReason(toKey)`.
- Constants: fixed column keys/order, priority order, role capability table (mirrors PRD §3 permission matrix as data, not scattered `if` statements).

### Commit 3 — Server actions & query helpers (`apps/web/lib`)
**Why third:** backend logic needs the schema (1) and shared rules (2) in place; UI (4–5) needs this to call into.

- `lib/queries/tasks.ts`: `getBoardTasks(projectId)` — lightweight board representation per architecture.md's NFR (no comments/photos payload), `getTaskDetails(taskId)`, `getMyTasks(userId)`.
- `lib/actions/tasks.ts`: `createTask`, `updateTask`, `archiveTask`, `assignWorker`, `changeStatus` (validates transition + reason via shared rules, sets/clears `completed_at`), `moveTask` (fractional `position` recompute, per architecture.md's documented approach), `addComment`.
- Every action re-checks authorization server-side (PRD 10.5: UI permission hiding is not enough) even though RLS is also in place — belt-and-suspenders per architecture.md's two-layer model.
- Error contract for optimistic-update rollback: actions return a typed `{ ok, error }` result the client can use to revert (PRD 10.4).

### Commit 4 — Kanban board UI (`apps/web/app/(app)/projects/[id]`, `components/kanban`)
**Why fourth:** first user-visible surface, depends on commits 1–3 only (no task-details/comments yet).

- Board page rendering the 5 fixed columns from `kanban_columns` (ordered by `position`), fed by `getBoardTasks`.
- `TaskCard` matching PRD §6 spec exactly: priority indicator, title, property/unit line, assignee-or-"Unassigned", due date, comment/photo counts — explicitly no full description on the card.
- Drag-and-drop with optimistic move + rollback on server error (US-04, 10.4), calling `moveTask`/`changeStatus`.
- Filter bar: property, assignee, priority, overdue (US-09), and a separate **My Tasks** view (US-10).
- Overdue badge computed client-side via the shared `isOverdue` helper — no new status.

### Commit 5 — Task Details, collaboration, and business-logic tests
**Why last:** depends on the board existing to navigate from, and closes out the PRD's remaining acceptance criteria.

- Task Details drawer (desktop) / full-screen route (mobile) per PRD §7: property, unit, assignee, priority, due date, description, photos, comments.
- Create/Edit Task modal (US-01), wired to `createTask`/`updateTask`.
- Blocked-reason prompt on transition to BLOCKED (US-05), reason picker + "Other" free text.
- Photo upload to Supabase Storage bucket `photos` at `{organization_id}/task/{task_id}/{uuid}.{ext}` per architecture.md, JPEG/PNG/WEBP only (US-07).
- Comment thread (US-08).
- Vitest suite for the shared business logic from commit 2 (transition matrix, overdue calc, reason-required rule) plus a server-action test for the 403-on-unauthorized-PATCH case (PRD 10.5) — satisfies the project's "tests for critical business logic" rule.

---

## 4. Explicitly out of scope (per PRD §12)

No column CRUD/customization, no workflow builder, no task dependencies/subtasks, no recurring tasks, no Gantt, no notification engine, no AI task generation, no time tracking inside Kanban, no financial fields. Architecture leaves room for these later (separate `time_entries`, future `kanban_columns` CRUD) without this plan building them now.
