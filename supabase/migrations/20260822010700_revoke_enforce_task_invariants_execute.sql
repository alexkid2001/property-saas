-- enforce_task_invariants (added in fix_review_findings) is a trigger
-- implementation detail like seed_kanban_columns before it: Postgres rejects
-- direct calls to a function returning `trigger`, so there is no reason to
-- leave it in the public RPC surface.

revoke execute on function public.enforce_task_invariants() from public, anon, authenticated;
