-- Tasks and their assignees. Adds three columns beyond architecture.md's
-- original `tasks` definition that docs/prd.md requires: blocked_reason
-- (US-05), completed_at (US-06/10.8), archived_at (10.9, soft delete only).

create type task_priority as enum ('low', 'medium', 'high', 'urgent');

create table tasks (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references projects(id) on delete cascade,
  column_id uuid not null references kanban_columns(id) on delete restrict,
  title text not null,
  description text,
  priority task_priority not null default 'medium',
  position numeric not null default 0,
  due_date date,
  estimated_hours numeric(6, 2),
  blocked_reason text,
  completed_at timestamptz,
  archived_at timestamptz,
  created_by uuid not null references auth.users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table tasks enable row level security;

create trigger set_tasks_updated_at
  before update on tasks
  for each row execute function public.set_updated_at();

-- Backend is the source of truth for completed_at (docs/prd.md US-06, 10.8):
-- entering the `done` column stamps it, leaving `done` clears it, and moving
-- within `done` without a column change leaves an existing timestamp intact.
create or replace function public.sync_task_completed_at()
returns trigger
language plpgsql
set search_path = public
as $$
declare
  v_key kanban_column_key;
begin
  select key into v_key from kanban_columns where id = new.column_id;

  if v_key = 'done' then
    if tg_op = 'INSERT' or old.column_id is distinct from new.column_id then
      new.completed_at := now();
    end if;
  else
    new.completed_at := null;
  end if;

  return new;
end;
$$;

create trigger trg_sync_task_completed_at
  before insert or update of column_id on tasks
  for each row execute function public.sync_task_completed_at();

-- task_assignees ---------------------------------------------------------
-- Many-to-many at the schema level (forward compatible); MVP server actions
-- enforce at most one row per task, per the implementation plan.

create table task_assignees (
  task_id uuid not null references tasks(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  primary key (task_id, user_id)
);

alter table task_assignees enable row level security;

-- Shared visibility rule for tasks/assignees/comments: owner/manager see all
-- tasks in their org; a viewer sees tasks on properties they have access to;
-- a worker sees only tasks they are assigned to (docs/prd.md §2.2-2.4).
create or replace function public.can_view_task(p_task_id uuid)
returns boolean
language sql
security definer
stable
set search_path = public
as $$
  select exists (
    select 1
    from tasks t
    join projects pr on pr.id = t.project_id
    join organization_members om
      on om.organization_id = pr.organization_id and om.user_id = auth.uid()
    where t.id = p_task_id
      and (
        om.role in ('owner', 'manager')
        or (om.role = 'viewer' and public.has_property_access(pr.property_id))
        or (
          om.role = 'worker'
          and exists (
            select 1 from task_assignees ta
            where ta.task_id = t.id and ta.user_id = auth.uid()
          )
        )
      )
  );
$$;

create policy tasks_select on tasks
  for select using (public.can_view_task(id));

-- Create task: owner/manager only (docs/prd.md §3 permission table).
create policy tasks_insert on tasks
  for insert with check (
    exists (
      select 1 from projects pr
      where pr.id = project_id and public.is_org_admin(pr.organization_id)
    )
  );

-- Update: owner/manager may edit any field; a worker may update only a task
-- assigned to them (e.g. status/blocked_reason). This policy is row-level
-- only — which *fields* a worker may change is enforced in the server action
-- layer (commit 3), per architecture.md's two-layer permission model.
create policy tasks_update on tasks
  for update using (
    exists (
      select 1 from projects pr
      where pr.id = tasks.project_id and public.is_org_admin(pr.organization_id)
    )
    or exists (
      select 1 from task_assignees ta
      where ta.task_id = tasks.id and ta.user_id = auth.uid()
    )
  );

-- No delete policy: tasks are archived (archived_at), never hard-deleted
-- (docs/prd.md 10.9), so DELETE is denied by default.

create policy task_assignees_select on task_assignees
  for select using (public.can_view_task(task_id));

-- Assign worker: owner/manager only (docs/prd.md §3).
create policy task_assignees_insert on task_assignees
  for insert with check (
    exists (
      select 1 from tasks t
      join projects pr on pr.id = t.project_id
      where t.id = task_id and public.is_org_admin(pr.organization_id)
    )
  );

create policy task_assignees_delete on task_assignees
  for delete using (
    exists (
      select 1 from tasks t
      join projects pr on pr.id = t.project_id
      where t.id = task_id and public.is_org_admin(pr.organization_id)
    )
  );
