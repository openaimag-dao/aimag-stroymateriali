-- История цен: каждое изменение products.price_kzt (загрузка прайса, пересчёт по курсу, правка вручную)
-- пишется в price_history триггером. Покупатель видит график цены на странице товара
-- и в кабинете — как изменились цены на товары из его КП.

create table price_history (
  id          bigint generated always as identity primary key,
  product_id  uuid not null references products(id) on delete cascade,
  price_kzt   numeric(14,2) not null,          -- новая цена с НДС
  changed_at  timestamptz not null default now()
);
create index price_history_product_idx on price_history (product_id, changed_at);

-- Только через функции ниже; закупка сюда не попадает.
alter table price_history enable row level security;
create policy price_history_staff on price_history for select to authenticated using (is_staff());

create or replace function log_price_change() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' or new.price_kzt is distinct from old.price_kzt then
    insert into price_history (product_id, price_kzt) values (new.id, new.price_kzt);
  end if;
  return new;
end $$;
revoke all on function log_price_change() from public, anon, authenticated;

create trigger products_price_history
  after insert or update of price_kzt on products
  for each row execute function log_price_change();

-- Отправная точка — текущие цены на дату их последнего изменения.
insert into price_history (product_id, price_kzt, changed_at)
select p.id, p.price_kzt, coalesce(p.price_updated_at, p.updated_at, now())
from products p
where not exists (select 1 from price_history h where h.product_id = p.id);

-- График цены товара для всех: цена на начало периода и все изменения за период (до 400 точек).
create or replace function catalog_price_history(p_id uuid, p_days int default 180)
returns table (changed_at timestamptz, price_kzt numeric)
language sql stable security definer set search_path = public as $$
  with lim as (select now() - make_interval(days => least(greatest(coalesce(p_days, 180), 7), 730)) as since),
  active as (select 1 from products where id = p_id and is_active)
  (select greatest(h.changed_at, lim.since), h.price_kzt
     from price_history h, lim
    where exists (select 1 from active) and h.product_id = p_id and h.changed_at <= lim.since
    order by h.changed_at desc limit 1)
  union all
  (select h.changed_at, h.price_kzt
     from price_history h, lim
    where exists (select 1 from active) and h.product_id = p_id and h.changed_at > lim.since
    order by h.changed_at limit 400)
  order by 1
$$;
revoke all on function catalog_price_history(uuid, int) from public;
grant execute on function catalog_price_history(uuid, int) to anon, authenticated;

-- Для кабинета: товары из КП своей компании — каталожная цена на дату последнего КП с этим товаром
-- и сейчас. Сравниваются каталожные цены, без персональной скидки и оптовых уровней,
-- поэтому разница — это именно изменение прайса.
create or replace function my_price_changes(p_limit int default 30)
returns table (product_id uuid, name text, unit text, last_quoted_at timestamptz, last_quote_number text,
               price_then numeric, price_now numeric, change_pct numeric, is_active boolean)
language sql stable security definer set search_path = public as $$
  with last_q as (
    select distinct on (qi.product_id) qi.product_id, q.created_at, q.number
      from quote_items qi
      join quotes q on q.id = qi.quote_id
     where qi.product_id is not null
       and q.company_id in (select my_company_ids())
     order by qi.product_id, q.created_at desc
  )
  select p.id, p.name, p.unit, l.created_at, l.number,
         t.price_kzt, p.price_kzt,
         case when t.price_kzt > 0 then round((p.price_kzt - t.price_kzt) / t.price_kzt * 100, 1) end,
         p.is_active
    from last_q l
    join products p on p.id = l.product_id
    cross join lateral (
      select coalesce(
        (select h.price_kzt from price_history h
          where h.product_id = p.id and h.changed_at <= l.created_at
          order by h.changed_at desc limit 1),
        (select h.price_kzt from price_history h
          where h.product_id = p.id order by h.changed_at limit 1)
      ) as price_kzt
    ) t
   where t.price_kzt is not null
   order by (p.price_kzt <> t.price_kzt) desc, abs(p.price_kzt - t.price_kzt) / nullif(t.price_kzt, 0) desc nulls last,
            l.created_at desc
   limit least(greatest(coalesce(p_limit, 30), 1), 100)
$$;
revoke all on function my_price_changes(int) from public, anon;
grant execute on function my_price_changes(int) to authenticated;
