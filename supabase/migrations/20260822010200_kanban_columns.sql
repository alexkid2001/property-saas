-- Kanban columns: kept as a table (architecture.md's documented, fractional-
-- position-friendly design) but the MVP fixes the workflow to 5 columns
-- (docs/prd.md §4) and exposes no create/rename/delete API. `key` is the
-- stable identifier business logic reasons about; `name`/`color` remain
-- free-form display fields for a possible future customization feature.

create type kanban_column_key as enum ('backlog', 'todo', 'in_progress', 'blocked', 'done');

create table kanban_columns (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references projects(id) on delete cascade,
  key kanban_column_key not null,
  name text not null,
  position integer not null,
  color text,
  unique (project_id, key)
);

alter table kanban_columns enable row level security;

-- Every project gets the fixed 5 columns automatically; there is no app-level
-- path to create columns, so this trigger is the only writer.
create or replace function public.seed_kanban_columns()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into kanban_columns (project_id, key, name, position, color) values
    (new.id, 'backlog', 'Backlog', 0, '#94a3b8'),
    (new.id, 'todo', 'To Do', 1, '#60a5fa'),
    (new.id, 'in_progress', 'In Progress', 2, '#fbbf24'),
    (new.id, 'blocked', 'Blocked', 3, '#f87171'),
    (new.id, 'done', 'Done', 4, '#34d399');
  return new;
end;
$$;

create trigger trg_seed_kanban_columns
  after insert on projects
  for each row execute function public.seed_kanban_columns();

-- Visibility follows project visibility: owner/manager/worker see the board
-- structure for any project in their org; a viewer only for properties
-- they've been granted access to. (Worker's *task* visibility is further
-- restricted to assigned tasks in the tasks migration — column names alone
-- aren't sensitive.)
create or replace function public.can_view_project(p_project_id uuid)
returns boolean
language sql
security definer
stable
set search_path = public
as $$
  select exists (
    select 1
    from projects pr
    join organization_members om
      on om.organization_id = pr.organization_id and om.user_id = auth.uid()
    where pr.id = p_project_id
      and (
        om.role in ('owner', 'manager', 'worker')
        or (om.role = 'viewer' and public.has_property_access(pr.property_id))
      )
  );
$$;

create policy kanban_columns_select on kanban_columns
  for select using (public.can_view_project(project_id));

-- No insert/update/delete policy: columns are only ever written by the
-- seeding trigger above (security definer, bypasses RLS), so direct client
-- writes are denied by default.
