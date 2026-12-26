-- ============================================================================================
--  "WAS THIS USEFUL?" IN PIP LAB
--  Run once in Supabase. Safe to run again. Needs admin-setup.sql first.
--  One line for each tool and day with two counts. No visitor, device, address or time of day.
-- ============================================================================================
create table if not exists public.tool_answers (
  day date not null default current_date,
  tool text not null check (tool ~ '^[a-z0-9-]{1,40}$'),
  yes int not null default 0,
  no int not null default 0,
  primary key (day, tool)
);
alter table public.tool_answers enable row level security;
revoke all on public.tool_answers from anon, authenticated;
grant select, delete on public.tool_answers to authenticated;
drop policy if exists "admin only" on public.tool_answers;
create policy "admin only" on public.tool_answers for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- the only thing a visitor can do: add one answer. Limits keep a script from filling the table.
create or replace function public.answer_tool(p_tool text, p_yes boolean) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if p_tool is null or p_yes is null or p_tool !~ '^[a-z0-9-]{1,40}$' then return; end if;
  if (select count(*) from public.tool_answers where day = current_date and tool <> p_tool) >= 200 then return; end if;
  insert into public.tool_answers as a (tool, yes, no) values (p_tool, p_yes::int, (not p_yes)::int)
  on conflict (day, tool) do update set yes = a.yes + excluded.yes, no = a.no + excluded.no where a.yes + a.no < 500;
end $$;
revoke all on function public.answer_tool(text, boolean) from public;
grant execute on function public.answer_tool(text, boolean) to anon, authenticated;
notify pgrst, 'reload schema';
