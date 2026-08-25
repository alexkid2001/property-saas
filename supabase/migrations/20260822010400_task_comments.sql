-- Task comments (docs/prd.md US-08). Listed in the PRD's recommended backend
-- entities but missing from architecture.md's table definitions.

create table task_comments (
  id uuid primary key default gen_random_uuid(),
  task_id uuid not null references tasks(id) on delete cascade,
  author_id uuid not null references auth.users(id),
  body text not null,
  created_at timestamptz not null default now()
);

alter table task_comments enable row level security;

create policy task_comments_select on task_comments
  for select using (public.can_view_task(task_id));

-- Comment: owner/manager/worker, not viewer (docs/prd.md §3: viewer cannot
-- comment). can_view_task() already restricts a worker to assigned tasks.
create policy task_comments_insert on task_comments
  for insert with check (
    author_id = auth.uid()
    and exists (
      select 1
      from tasks t
      join projects pr on pr.id = t.project_id
      join organization_members om
        on om.organization_id = pr.organization_id and om.user_id = auth.uid()
      where t.id = task_id and om.role in ('owner', 'manager', 'worker')
    )
    and public.can_view_task(task_id)
  );

-- Comments are an immutable communication trail: no update policy. A comment
-- author may delete their own comment; owner/manager may moderate any.
create policy task_comments_delete on task_comments
  for delete using (
    author_id = auth.uid()
    or exists (
      select 1
      from tasks t
      join projects pr on pr.id = t.project_id
      where t.id = task_id and public.is_org_admin(pr.organization_id)
    )
  );
