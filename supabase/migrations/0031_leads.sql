-- Заявки на звонок от покупателей без входа: имя, телефон и что нужно.
create table leads (
  id          uuid primary key default gen_random_uuid(),
  created_at  timestamptz not null default now(),
  name        text not null,
  phone       text not null,                 -- только цифры
  comment     text,
  items       jsonb not null default '[]',   -- [{product_id, name, unit, qty}] — названия берутся из каталога
  done        boolean not null default false
);
create index leads_created_idx on leads (created_at desc);
alter table leads enable row level security;
create policy leads_staff_read on leads for select to authenticated using (is_staff());
create policy leads_staff_update on leads for update to authenticated using (is_staff()) with check (is_staff());
revoke all on leads from anon, authenticated;
grant select on leads to authenticated;
grant update (done) on leads to authenticated;

-- Единственный способ добавить заявку: проверки и ограничение частоты от спама.
create or replace function create_lead(p_name text, p_phone text, p_comment text, p_items jsonb default '[]')
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_name  text := btrim(coalesce(p_name, ''));
  v_phone text := regexp_replace(coalesce(p_phone, ''), '\D', '', 'g');
  v_items jsonb;
begin
  if length(v_name) not between 2 and 80 then raise exception 'bad_name'; end if;
  if length(v_phone) not between 10 and 15 then raise exception 'bad_phone'; end if;
  if length(coalesce(p_comment, '')) > 1000 then raise exception 'bad_comment'; end if;
  if jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) > 100 then raise exception 'bad_items'; end if;

  perform pg_advisory_xact_lock(hashtext('create_lead'));
  if (select count(*) from leads where phone = v_phone and created_at > now() - interval '1 hour') >= 3
     or (select count(*) from leads where created_at > now() - interval '1 hour') >= 40 then
    raise exception 'too_many';
  end if;

  select coalesce(jsonb_agg(jsonb_build_object('product_id', p.id, 'name', p.name, 'unit', p.unit, 'qty', i.qty) order by i.ord), '[]')
    into v_items
  from (select (e->>'product_id')::uuid as product_id, (e->>'qty')::numeric as qty, ord
          from jsonb_array_elements(p_items) with ordinality as x(e, ord)) i
  join products p on p.id = i.product_id and p.is_active
  where i.qty is null or (i.qty > 0 and i.qty <= 1000000);   -- без количества: вопрос с карточки товара

  insert into leads (name, phone, comment, items)
  values (v_name, v_phone, nullif(btrim(p_comment), ''), v_items);
  return jsonb_build_object('name', v_name, 'phone', v_phone, 'items', v_items);
end $$;
revoke all on function create_lead(text, text, text, jsonb) from public;
grant execute on function create_lead(text, text, text, jsonb) to anon, authenticated;
notify pgrst, 'reload schema';
