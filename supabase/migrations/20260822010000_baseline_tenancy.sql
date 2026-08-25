-- Baseline multi-tenancy tables required by the Kanban module.
-- Nothing existed yet in this repo/project, so this migration stands up the
-- minimal prerequisite schema from docs/architecture.md (organizations,
-- organization_members, properties, projects) before layering Kanban-specific
-- tables on top in later migrations. `viewer` is included in the role enum
-- from the start (docs/architecture.md originally only listed owner/manager/worker).

create extension if not exists pgcrypto;

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

-- organizations ---------------------------------------------------------

create table organizations (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  created_at timestamptz not null default now()
);

alter table organizations enable row level security;

-- organization_members ---------------------------------------------------

create type organization_role as enum ('owner', 'manager', 'worker', 'viewer');

create table organization_members (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references organizations(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role organization_role not null,
  created_at timestamptz not null default now(),
  unique (organization_id, user_id)
);

alter table organization_members enable row level security;

-- Security-definer helpers used throughout Kanban RLS policies. Defined here
-- (owned by the migration role, which bypasses RLS) to avoid recursive RLS
-- lookups against organization_members from its own policies.

create or replace function public.is_org_member(p_org_id uuid)
returns boolean
language sql
security definer
stable
set search_path = public
as $$
  select exists (
    select 1 from organization_members
    where organization_id = p_org_id and user_id = auth.uid()
  );
$$;

create or replace function public.is_org_admin(p_org_id uuid)
returns boolean
language sql
security definer
stable
set search_path = public
as $$
  select exists (
    select 1 from organization_members
    where organization_id = p_org_id
      and user_id = auth.uid()
      and role in ('owner', 'manager')
  );
$$;

create or replace function public.is_org_owner(p_org_id uuid)
returns boolean
language sql
security definer
stable
set search_path = public
as $$
  select exists (
    select 1 from organization_members
    where organization_id = p_org_id
      and user_id = auth.uid()
      and role = 'owner'
  );
$$;

-- organizations policies: membership required to read; only an owner manages
-- the org row itself (matches architecture.md "Manage org settings: owner").
create policy organizations_select on organizations
  for select using (public.is_org_member(id));

create policy organizations_update on organizations
  for update using (public.is_org_owner(id));

-- organization_members policies: a user can always see their own membership;
-- owners/managers can see and manage the roster. Only an owner may add/remove
-- members (architecture.md: "Invite / remove members: owner").
create policy organization_members_select on organization_members
  for select using (user_id = auth.uid() or public.is_org_admin(organization_id));

create policy organization_members_insert on organization_members
  for insert with check (public.is_org_owner(organization_id));

create policy organization_members_update on organization_members
  for update using (public.is_org_owner(organization_id));

create policy organization_members_delete on organization_members
  for delete using (public.is_org_owner(organization_id));

-- properties ---------------------------------------------------------------

create table properties (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references organizations(id) on delete cascade,
  name text not null,
  address text,
  city text,
  country text,
  lat numeric(10, 7),
  lng numeric(10, 7),
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table properties enable row level security;

create trigger set_properties_updated_at
  before update on properties
  for each row execute function public.set_updated_at();

create policy properties_select on properties
  for select using (public.is_org_member(organization_id));

create policy properties_insert on properties
  for insert with check (public.is_org_admin(organization_id));

create policy properties_update on properties
  for update using (public.is_org_admin(organization_id));

-- projects -------------------------------------------------------------

create type project_status as enum ('planning', 'active', 'on_hold', 'done');

create table projects (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references organizations(id) on delete cascade,
  property_id uuid not null references properties(id) on delete cascade,
  name text not null,
  description text,
  status project_status not null default 'planning',
  start_date date,
  end_date date,
  budget_cents bigint,
  created_by uuid not null references auth.users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table projects enable row level security;

create trigger set_projects_updated_at
  before update on projects
  for each row execute function public.set_updated_at();

create policy projects_select on projects
  for select using (public.is_org_member(organization_id));

create policy projects_insert on projects
  for insert with check (public.is_org_admin(organization_id));

create policy projects_update on projects
  for update using (public.is_org_admin(organization_id));
