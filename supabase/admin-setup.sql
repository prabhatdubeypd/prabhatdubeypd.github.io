-- ============================================================================================
--  ADMIN + ANALYTICS SETUP
--  Run this once in Supabase: SQL Editor > New query > paste everything > Run.
--  It is safe to run again. It never deletes or changes your content.
--
--  Then make yourself the admin:
--   1. Authentication > Users > Add user: your email and a strong password (tick "Auto confirm").
--   2. In a new SQL query, with that same email:
--        insert into public.admins (user_id) select id from auth.users where email = 'YOU@EXAMPLE.COM';
--   3. Authentication > Sign In / Providers: turn OFF "Allow new users to sign up".
-- ============================================================================================

-- ---------- 1. who is an admin ----------
create table if not exists public.admins (
  user_id uuid primary key references auth.users (id) on delete cascade,
  added_at timestamptz not null default now()
);
alter table public.admins enable row level security; -- no policies: only the SQL editor can change it
revoke all on public.admins from anon, authenticated;

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.admins where user_id = auth.uid());
$$;
revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to anon, authenticated;

-- ---------- 2. settings used by the designs and by tracking ----------
alter table public.site_settings add column if not exists design text not null default 'classic';
alter table public.site_settings add column if not exists design_options jsonb not null default '{}';
alter table public.site_settings add column if not exists tracking jsonb not null default '{}';

-- ---------- 3. admins can read and change everything the site uses ----------
do $$
declare
  t text;
  locked boolean;
  content text[] := array['profile','features','ui_strings','roles','categories','projects','timeline','theme_colors',
    'site_settings','site_meta','snippets','policies','card','card_items','games','game_settings','bot_settings','bio_page','bio_links'];
  visitors text[] := array['inquiries','site_events','link_clicks','game_scores']; -- filled in by visitors
begin
  foreach t in array content || visitors loop
    if to_regclass('public.' || t) is null then continue; end if;
    select relrowsecurity into locked from pg_class where oid = to_regclass('public.' || t);
    -- a table without row security could be changed by anyone: close it, keeping what the site needs
    if not locked then
      execute format('alter table public.%I enable row level security', t);
      if t = any (content) or t = 'game_scores' then
        execute format('drop policy if exists "website can read" on public.%I', t);
        execute format('create policy "website can read" on public.%I for select to anon, authenticated using (true)', t);
      end if;
      if t = any (visitors) then
        execute format('drop policy if exists "visitors can add" on public.%I', t);
        execute format('create policy "visitors can add" on public.%I for insert to anon, authenticated with check (true)', t);
      end if;
    end if;
    execute format('drop policy if exists "admin can do everything" on public.%I', t);
    execute format('create policy "admin can do everything" on public.%I for all to authenticated using (public.is_admin()) with check (public.is_admin())', t);
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
  end loop;
end $$;
grant usage, select on all sequences in schema public to authenticated;

-- enquiries: read / unread in the inbox
alter table if exists public.inquiries add column if not exists seen boolean not null default false;

-- ---------- 4. uploads from the admin (bucket "assets") ----------
drop policy if exists "admin manages assets" on storage.objects;
create policy "admin manages assets" on storage.objects for all to authenticated
  using (bucket_id = 'assets' and public.is_admin())
  with check (bucket_id = 'assets' and public.is_admin());

-- ---------- 5. analytics ----------
create table if not exists public.site_visits (
  id uuid primary key,
  visitor uuid,                    -- only when the visitor accepted analytics
  is_return boolean not null default false,
  started_at timestamptz not null default now(),
  last_at timestamptz not null default now(),
  device text, os text, browser text, screen text, viewport_w int,
  lang text, tz text, country text,
  referrer text, utm_source text, utm_medium text, utm_campaign text, landing text,
  design text, theme text,
  active_secs int not null default 0,
  depth int not null default 0,    -- deepest scroll, percent
  clicks int not null default 0, rage int not null default 0, dead int not null default 0, errors int not null default 0,
  sections jsonb not null default '{}', -- seconds spent per section
  vitals jsonb not null default '{}',
  events_n int not null default 0,
  replay_n int not null default 0
);
create index if not exists site_visits_started on public.site_visits (started_at desc);
create index if not exists site_visits_last on public.site_visits (last_at desc);
create index if not exists site_visits_visitor on public.site_visits (visitor) where visitor is not null;

create table if not exists public.visit_events (
  id bigint generated always as identity primary key,
  visit_id uuid not null references public.site_visits (id) on delete cascade,
  at timestamptz not null default now(),
  kind text not null,              -- section, click, rage, dead, error, event
  name text, section text,
  x real, y real,                  -- position inside the section, 0 to 1
  design text, device text
);
create index if not exists visit_events_visit on public.visit_events (visit_id);
create index if not exists visit_events_kind on public.visit_events (kind, at desc);

create table if not exists public.visit_replays (
  visit_id uuid not null references public.site_visits (id) on delete cascade,
  seq int not null,
  data text not null,              -- compressed recording
  at timestamptz not null default now(),
  primary key (visit_id, seq)
);

alter table public.site_visits enable row level security;
alter table public.visit_events enable row level security;
alter table public.visit_replays enable row level security;
revoke all on public.site_visits, public.visit_events, public.visit_replays from anon, authenticated;
grant select, delete on public.site_visits, public.visit_events, public.visit_replays to authenticated;
drop policy if exists "admin reads visits" on public.site_visits;
drop policy if exists "admin reads events" on public.visit_events;
drop policy if exists "admin reads replays" on public.visit_replays;
create policy "admin reads visits" on public.site_visits for all to authenticated using (public.is_admin());
create policy "admin reads events" on public.visit_events for all to authenticated using (public.is_admin());
create policy "admin reads replays" on public.visit_replays for all to authenticated using (public.is_admin());

-- The only way in for visitors. No IP address is stored; sizes and counts are capped so nobody can fill the database.
create or replace function public.track_visit(p jsonb) returns void
language plpgsql security definer set search_path = '' as $$
declare
  vid uuid := (p ->> 'id')::uuid;
  who uuid := (p ->> 'visitor')::uuid;
  v public.site_visits;
  f jsonb := coalesce(p -> 'first', '{}');
  opts jsonb;
  keep int;
  added int := 0;
begin
  if vid is null or length(p::text) > 900000 then return; end if;
  select tracking into opts from public.site_settings where id = 1;
  if (opts ->> 'on') = 'false' then return; end if;

  select * into v from public.site_visits where id = vid;
  if v.id is null then
    if (select count(*) from public.site_visits where started_at > now() - interval '1 day') >= 20000 then return; end if;
    insert into public.site_visits (id, device, os, browser, screen, viewport_w, lang, tz, country, referrer,
      utm_source, utm_medium, utm_campaign, landing, design, theme)
    values (vid,
      case when f ->> 'device' in ('phone', 'tablet', 'desktop') then f ->> 'device' else 'desktop' end,
      left(f ->> 'os', 20), left(f ->> 'browser', 20), left(f ->> 'screen', 12), least((f ->> 'vw')::int, 10000),
      left(f ->> 'lang', 12), left(f ->> 'tz', 40),
      left(nullif(current_setting('request.headers', true), '')::json ->> 'cf-ipcountry', 2),
      left(f ->> 'referrer', 80), left(f ->> 'utm_source', 60), left(f ->> 'utm_medium', 60), left(f ->> 'utm_campaign', 60),
      left(f ->> 'landing', 80), left(f ->> 'design', 24), left(f ->> 'theme', 8))
    on conflict (id) do nothing;
    select * into v from public.site_visits where id = vid;

    if random() < 0.02 then -- housekeeping, now and then
      keep := greatest(1, least(365, coalesce((opts ->> 'days')::int, 30)));
      delete from public.visit_replays where at < now() - make_interval(days => keep);
      delete from public.visit_events where at < now() - interval '180 days';
      delete from public.site_visits where started_at < now() - interval '400 days';
    end if;
  end if;
  if v.started_at < now() - interval '12 hours' then return; end if;

  if v.events_n < 800 and jsonb_typeof(p -> 'events') = 'array' then
    insert into public.visit_events (visit_id, at, kind, name, section, x, y, design, device)
    select vid, now() - make_interval(secs => greatest(0, least(120, coalesce((e ->> 'ago')::real, 0)))),
      e ->> 'k', left(e ->> 'n', 120), left(e ->> 's', 40),
      case when e ->> 'x' is not null then greatest(0, least(1, (e ->> 'x')::real)) end,
      case when e ->> 'y' is not null then greatest(0, least(1, (e ->> 'y')::real)) end, v.design, v.device
    from jsonb_array_elements(p -> 'events') with ordinality as q(e, i)
    where i <= 60 and e ->> 'k' in ('section', 'click', 'rage', 'dead', 'error', 'event');
    get diagnostics added = row_count;
  end if;

  if p ->> 'replay' is not null and who is not null and coalesce(opts ->> 'replay', 'true') <> 'false'
     and v.replay_n < 60 and length(p ->> 'replay') < 800000
     and pg_total_relation_size('public.visit_replays') < 200 * 1024 * 1024 then
    insert into public.visit_replays (visit_id, seq, data)
    values (vid, greatest(0, least(1000, (p ->> 'seq')::int)), p ->> 'replay') on conflict do nothing;
  end if;

  update public.site_visits set
    last_at = now(),
    visitor = coalesce(who, visitor),
    is_return = is_return or (who is not null and visitor is null
      and exists (select 1 from public.site_visits o where o.visitor = who and o.id <> vid)),
    active_secs = greatest(active_secs, least(43200, coalesce((p ->> 'active')::int, 0))),
    depth = greatest(depth, least(100, coalesce((p ->> 'depth')::int, 0))),
    clicks = clicks + (select count(*) from jsonb_array_elements(coalesce(p -> 'events', '[]')) e where e ->> 'k' = 'click'),
    rage = rage + (select count(*) from jsonb_array_elements(coalesce(p -> 'events', '[]')) e where e ->> 'k' = 'rage'),
    dead = dead + (select count(*) from jsonb_array_elements(coalesce(p -> 'events', '[]')) e where e ->> 'k' = 'dead'),
    errors = errors + (select count(*) from jsonb_array_elements(coalesce(p -> 'events', '[]')) e where e ->> 'k' = 'error'),
    sections = case when jsonb_typeof(p -> 'sections') = 'object' and length((p -> 'sections')::text) < 2000 then p -> 'sections' else sections end,
    vitals = case when jsonb_typeof(p -> 'vitals') = 'object' and length((p -> 'vitals')::text) < 400 then p -> 'vitals' else vitals end,
    events_n = events_n + added,
    replay_n = (select count(*) from public.visit_replays where visit_id = vid)
  where id = vid;
end $$;
revoke all on function public.track_visit(jsonb) from public;
grant execute on function public.track_visit(jsonb) to anon, authenticated;

notify pgrst, 'reload schema';
select 'Setup finished. Now add yourself to the admins table (step 2 at the top).' as result;
