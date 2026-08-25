-- Per-property access scoping, needed for the `viewer` role (docs/prd.md §2.4)
-- which is not org-wide by default and has no home in architecture.md's
-- original schema.

create table property_members (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references organizations(id) on delete cascade,
  property_id uuid not null references properties(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (property_id, user_id)
);

alter table property_members enable row level security;

-- Owners/managers always have access to every property in their org; anyone
-- else (chiefly `viewer`) needs an explicit row here.
create or replace function public.has_property_access(p_property_id uuid)
returns boolean
language sql
security definer
stable
set search_path = public
as $$
  select exists (
    select 1 from properties p
    where p.id = p_property_id and public.is_org_admin(p.organization_id)
  )
  or exists (
    select 1 from property_members pm
    where pm.property_id = p_property_id and pm.user_id = auth.uid()
  );
$$;

create policy property_members_select on property_members
  for select using (user_id = auth.uid() or public.is_org_admin(organization_id));

create policy property_members_insert on property_members
  for insert with check (public.is_org_admin(organization_id));

create policy property_members_delete on property_members
  for delete using (public.is_org_admin(organization_id));
