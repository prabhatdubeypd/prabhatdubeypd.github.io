-- ============================================================================================
--  TEMPLATES (admin only)
--  Run once in Supabase: SQL Editor > New query > paste everything > Run. Safe to run again.
--  Needs admin-setup.sql first. Only people in the admins table can see, add or delete templates.
-- ============================================================================================
create table if not exists public.templates (
  id text primary key check (id ~ '^[a-z0-9-]{1,40}$'),
  name text not null,
  info jsonb not null default '{}',  -- what it is, what it is built with, what was changed
  prompt text not null default '',
  bytes int not null default 0,      -- size of the built site in the private bucket, 0 when there is none
  added_at timestamptz not null default now()
);
alter table public.templates enable row level security;
revoke all on public.templates from anon, authenticated;
grant select, insert, update, delete on public.templates to authenticated;
drop policy if exists "admin only" on public.templates;
create policy "admin only" on public.templates for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- the built sites, in a private bucket: no public links
insert into storage.buckets (id, name, public) values ('templates', 'templates', false)
on conflict (id) do update set public = false;
drop policy if exists "admin manages templates" on storage.objects;
create policy "admin manages templates" on storage.objects for all to authenticated
  using (bucket_id = 'templates' and public.is_admin())
  with check (bucket_id = 'templates' and public.is_admin());

notify pgrst, 'reload schema';
select 'Templates are ready. Open the admin and add your files.' as result;
