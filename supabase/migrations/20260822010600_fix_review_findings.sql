-- Fixes for the commit-1 review findings (cross-org task reparenting,
-- cross-org property_members grants, forgeable completed_at, missing
-- projects delete policy, unenforced blocked_reason, column/project
-- mismatch, duplicated RLS predicates, missing indexes, slug format).

-- 1) Shared helpers to remove the duplicated "is admin of this
--    task's/project's org" predicate that was hand-copied across 5 policies.
create or replace function public.is_project_admin(p_project_id uuid)
returns boolean
language sql
security definer
stable
set search_path = public
as $$
  select exists (
    select 1 from projects pr
    where pr.id = p_project_id and public.is_org_admin(pr.organization_id)
  );
$$;

create or replace function public.is_task_admin(p_task_id uuid)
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
    where t.id = p_task_id and public.is_org_admin(pr.organization_id)
  );
$$;

drop policy tasks_insert on tasks;
create policy tasks_insert on tasks
  for insert with check (public.is_project_admin(project_id));

drop policy tasks_update on tasks;
create policy tasks_update on tasks
  for update using (
    public.is_project_admin(tasks.project_id)
    or exists (
      select 1 from task_assignees ta
      where ta.task_id = tasks.id and ta.user_id = auth.uid()
    )
  );

drop policy task_assignees_insert on task_assignees;
create policy task_assignees_insert on task_assignees
  for insert with check (public.is_task_admin(task_id));

drop policy task_assignees_delete on task_assignees;
create policy task_assignees_delete on task_assignees
  for delete using (public.is_task_admin(task_id));

drop policy task_comments_delete on task_comments;
create policy task_comments_delete on task_comments
  for delete using (author_id = auth.uid() or public.is_task_admin(task_id));

-- 2) RLS alone can't compare a row's old and new values, so the
--    cross-org-reparent hole (tasks_update had no WITH CHECK pinning
--    project_id) and the column_id/project_id integrity gap are closed with
--    a trigger instead, which has direct OLD/NEW access. This also enforces
--    blocked_reason on entry to the `blocked` column (previously unenforced
--    anywhere).
create or replace function public.enforce_task_invariants()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_old_org uuid;
  v_new_org uuid;
  v_new_key kanban_column_key;
begin
  if tg_op = 'UPDATE' and new.project_id is distinct from old.project_id then
    select organization_id into v_old_org from projects where id = old.project_id;
    select organization_id into v_new_org from projects where id = new.project_id;

    if v_new_org is distinct from v_old_org then
      raise exception 'A task cannot be moved to a project in a different organization';
    end if;

    if not public.is_org_admin(v_old_org) then
      raise exception 'Only an organization owner or manager may move a task between projects';
    end if;
  end if;

  if not exists (
    select 1 from kanban_columns kc
    where kc.id = new.column_id and kc.project_id = new.project_id
  ) then
    raise exception 'column_id must belong to the task''s project';
  end if;

  select key into v_new_key from kanban_columns where id = new.column_id;

  if v_new_key = 'blocked' and coalesce(btrim(new.blocked_reason), '') = '' then
    raise exception 'blocked_reason is required when a task is moved to the Blocked column';
  end if;

  return new;
end;
$$;

create trigger trg_enforce_task_invariants
  before insert or update on tasks
  for each row execute function public.enforce_task_invariants();

revoke execute on function public.enforce_task_invariants() from public, anon, authenticated;

-- 3) completed_at was only re-synced when column_id was part of the SET
--    list, so a client could PATCH completed_at directly as long as it left
--    column_id alone. Fire on every insert/update instead so the backend
--    always has the final say, and explicitly re-assert the existing value
--    when the column doesn't change (so an unrelated edit to a `done` task
--    doesn't bump its completion time).
drop trigger trg_sync_task_completed_at on tasks;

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
    else
      new.completed_at := old.completed_at;
    end if;
  else
    new.completed_at := null;
  end if;

  return new;
end;
$$;

create trigger trg_sync_task_completed_at
  before insert or update on tasks
  for each row execute function public.sync_task_completed_at();

-- 4) property_members_insert only checked that the caller administers the
--    stated organization_id, never that property_id actually belongs to it,
--    letting an admin grant a viewer access to another org's property.
drop policy property_members_insert on property_members;
create policy property_members_insert on property_members
  for insert with check (
    public.is_org_admin(organization_id)
    and exists (
      select 1 from properties p
      where p.id = property_id and p.organization_id = property_members.organization_id
    )
  );

-- 5) docs/architecture.md documents "Create / edit / delete projects" as
--    owner/manager, but no delete policy existed.
create policy projects_delete on projects
  for delete using (public.is_org_admin(organization_id));

-- 6) URL-safe slug format, per architecture.md's own description of the
--    column ("URL-safe identifier"). Table is empty, so backfill is moot.
alter table organizations
  add constraint organizations_slug_format check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$');

-- 7) Indexes on FK/filter columns that RLS policies and the PRD's core
--    queries (My Tasks, board fetch, overdue filter) hit repeatedly.
--    Postgres does not auto-index FK columns.
create index if not exists idx_task_assignees_user_id on task_assignees (user_id);
create index if not exists idx_tasks_project_not_archived on tasks (project_id) where archived_at is null;
create index if not exists idx_tasks_due_date on tasks (due_date) where archived_at is null and due_date is not null;
create index if not exists idx_task_comments_task_id on task_comments (task_id);
create index if not exists idx_property_members_user_id on property_members (user_id);
