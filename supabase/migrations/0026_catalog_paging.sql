-- Большой ассортимент: подразделы электрики и постраничная выдача товаров без вариантов.
insert into categories (parent_id, slug, name, markup_pct, sort)
select p.id, v.slug, v.name, p.markup_pct, v.sort
from categories p
cross join (values
  ('el-cable',    'Кабель и провод',                      1),
  ('el-breakers', 'Автоматы, реле и защита',              2),
  ('el-sockets',  'Розетки, выключатели и разъёмы',       3),
  ('el-lighting', 'Лампы и светильники',                  4),
  ('el-boards',   'Щиты, корпуса и шины',                 5),
  ('el-channels', 'Кабель-каналы, трубы и лотки',         6),
  ('el-fittings', 'Монтажная и кабельная арматура',       7),
  ('el-other',    'Приборы, удлинители и тёплый пол',     8)
) as v(slug, name, sort)
where p.slug = 'electro'
on conflict (slug) do nothing;

-- фильтр по сечению переезжает вместе с кабелем в его подраздел
insert into category_attributes (category_id, attribute_id, is_filter, is_variant, sort)
select c.id, ca.attribute_id, ca.is_filter, ca.is_variant, ca.sort
from category_attributes ca
join categories p on p.id = ca.category_id and p.slug = 'electro'
join categories c on c.slug = 'el-cable'
on conflict do nothing;

-- Товары с вариантами (группы) — все сразу, их немного.
create or replace function catalog_grouped_public(p_category_ids int[])
returns table (id uuid, name text, spec text, unit text, price_kzt numeric, in_stock boolean, lead_time_days int,
               group_id uuid, attrs jsonb, tiers jsonb)
language sql stable security definer set search_path = public as $$
  select p.id, p.name, p.spec, p.unit, p.price_kzt, p.in_stock, p.lead_time_days, p.group_id,
         coalesce((select jsonb_object_agg(a.code, pa.value)
                     from product_attributes pa join attributes a on a.id = pa.attribute_id
                    where pa.product_id = p.id), '{}'::jsonb),
         coalesce((select jsonb_agg(jsonb_build_object('min_qty', t.min_qty, 'price_kzt', t.price_kzt) order by t.min_qty)
                     from price_tiers t where t.product_id = p.id), '[]'::jsonb)
  from products p
  where p.is_active and p.group_id is not null and p.category_id = any (p_category_ids[1:50])
  order by p.name
  limit 1000
$$;
revoke all on function catalog_grouped_public(int[]) from public;
grant execute on function catalog_grouped_public(int[]) to anon, authenticated;

-- Остальные товары — страницами, с общим количеством.
create or replace function catalog_loose_public(p_category_ids int[], p_limit int, p_offset int)
returns table (id uuid, name text, spec text, unit text, price_kzt numeric, in_stock boolean, lead_time_days int,
               tiers jsonb, total bigint)
language sql stable security definer set search_path = public as $$
  select p.id, p.name, p.spec, p.unit, p.price_kzt, p.in_stock, p.lead_time_days,
         coalesce((select jsonb_agg(jsonb_build_object('min_qty', t.min_qty, 'price_kzt', t.price_kzt) order by t.min_qty)
                     from price_tiers t where t.product_id = p.id), '[]'::jsonb),
         count(*) over ()
  from products p
  where p.is_active and p.group_id is null and p.category_id = any (p_category_ids[1:50])
  order by p.in_stock desc, p.name, p.id
  limit least(greatest(p_limit, 1), 100) offset greatest(p_offset, 0)
$$;
revoke all on function catalog_loose_public(int[], int, int) from public;
grant execute on function catalog_loose_public(int[], int, int) to anon, authenticated;

-- Карта сайта: до 40 000 товаров (читается порциями по 1000).
create or replace function catalog_product_ids()
returns table (id uuid, updated_at timestamptz)
language sql stable security definer set search_path = public as $$
  select p.id, p.updated_at from products p where p.is_active order by p.updated_at desc, p.id limit 40000
$$;

-- Поиск по тысячам позиций: нормализованный текст хранится в таблице, а не считается на каждый запрос.
alter table products
  add column if not exists search_doc text
    generated always as (search_norm(name || ' ' || coalesce(spec, '') || ' ' || sku)) stored,
  add column if not exists search_vec tsvector
    generated always as (to_tsvector('russian', search_norm(name || ' ' || coalesce(spec, '') || ' ' || sku))) stored;

create or replace function catalog_search_public(p_q text)
returns table (id uuid, name text, spec text, unit text, price_kzt numeric, in_stock boolean, lead_time_days int, tiers jsonb)
language sql stable security definer set search_path = public as $$
  with t as materialized (
    -- те же правила, что в search_matches, но слова запроса разбираются один раз
    select case when tok ~ '^[0-9]' then '(^|[^0-9.x])' || replace(tok, '.', '\.') || '($|[^0-9x]|\.($|[^0-9]))'
                else '(^|[^а-яa-z])' || replace(tok, '.', '\.') end as re,
           case when tok ~ '^[0-9]' then null else plainto_tsquery('russian', tok) end as tsq
    from (select rtrim(ltrim(x, '.'), '.') as tok
          from regexp_split_to_table(regexp_replace(search_norm(p_q), '([0-9])(мм|кг)\M', '\1 \2', 'g'), '[^а-яa-z0-9.]+') x) s
    where tok <> '' and length(trim(coalesce(p_q, ''))) between 1 and 200
  )
  select p.id, p.name, p.spec, p.unit, p.price_kzt, p.in_stock, p.lead_time_days,
         coalesce((select jsonb_agg(jsonb_build_object('min_qty', pt.min_qty, 'price_kzt', pt.price_kzt) order by pt.min_qty)
                     from price_tiers pt where pt.product_id = p.id), '[]'::jsonb)
  from products p
  where p.is_active
    and exists (select 1 from t)
    and not exists (select 1 from t where not (p.search_doc ~ t.re or coalesce(p.search_vec @@ t.tsq, false)))
  order by p.in_stock desc, p.name
  limit 200
$$;
