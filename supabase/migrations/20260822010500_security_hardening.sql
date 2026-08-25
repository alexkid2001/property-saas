-- Address supabase security-advisor warnings from the prior 5 migrations.

-- Pin search_path on the updated_at trigger function (was mutable).
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

-- seed_kanban_columns is an internal trigger implementation detail (it can
-- only run as a trigger anyway — Postgres rejects direct calls to a function
-- returning `trigger` — but there is no reason to leave it in the public
-- RPC surface).
revoke execute on function public.seed_kanban_columns() from public, anon, authenticated;
