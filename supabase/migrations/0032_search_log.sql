-- Что ищут на сайте и чего не находят. Без привязки к человеку: только текст запроса и счётчики.
create table search_log (
  q          text primary key,
  times      integer not null default 1,
  found      integer not null default 0,     -- сколько нашлось в последний раз
  created_at timestamptz not null default now(),
  last_at    timestamptz not null default now()
);
create index search_log_last_idx on search_log (last_at desc);
create index search_log_created_idx on search_log (created_at desc);
alter table search_log enable row level security;
create policy search_log_staff_read on search_log for select to authenticated using (is_staff());
revoke all on search_log from anon, authenticated;
grant select on search_log to authenticated;

-- Единственный способ записи. Телефоны и email не сохраняем; поток новых строк ограничен от спама.
create or replace function log_search(p_q text, p_found integer)
returns void language plpgsql security definer set search_path = public as $$
declare
  v_q     text := lower(btrim(regexp_replace(coalesce(p_q, ''), '\s+', ' ', 'g')));
  v_found integer := least(greatest(coalesce(p_found, 0), 0), 10000);
begin
  if length(v_q) not between 2 and 80 then return; end if;
  if v_q like '%@%' or v_q ~ '(\d[ ()+-]*){10,}' then return; end if;

  update search_log set times = times + 1, found = v_found, last_at = now() where q = v_q;
  if found then return; end if;
  if (select count(*) from search_log where created_at > now() - interval '1 hour') >= 300
     or (select count(*) from search_log) >= 20000 then
    return;
  end if;
  insert into search_log (q, found) values (v_q, v_found) on conflict (q) do nothing;
end $$;
revoke all on function log_search(text, integer) from public;
grant execute on function log_search(text, integer) to anon, authenticated;
notify pgrst, 'reload schema';
