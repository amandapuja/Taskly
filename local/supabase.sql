begin;
create table public.taskly_workspaces (
 user_id uuid primary key default auth.uid() references auth.users(id) on delete cascade,
 rev uuid not null,
 data text not null check(length(data) <= 390000)
);
alter table public.taskly_workspaces enable row level security;
revoke all on table public.taskly_workspaces from public, anon, authenticated;
grant select, insert, update on table public.taskly_workspaces to authenticated;
create policy read_own on public.taskly_workspaces for select to authenticated using ((select auth.uid()) = user_id);
create policy create_own on public.taskly_workspaces for insert to authenticated with check ((select auth.uid()) = user_id);
create policy change_own on public.taskly_workspaces for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
commit;
