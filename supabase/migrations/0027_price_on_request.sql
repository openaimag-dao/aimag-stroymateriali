-- «Цена по запросу»: price_kzt = 0. Такой товар виден в каталоге, но не продаётся без цены.

-- ни КП, ни счёт не получат строку с нулевой ценой, каким бы путём она ни создавалась
create or replace function quote_items_require_price() returns trigger
language plpgsql as $$
begin
  if new.price_kzt <= 0 then raise exception 'price_on_request'; end if;
  return new;
end $$;
drop trigger if exists quote_items_price_required on quote_items;
create trigger quote_items_price_required before insert or update of price_kzt on quote_items
  for each row execute function quote_items_require_price();

-- в историю цен нули не пишутся
create or replace function log_price_change() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.price_kzt > 0 and (tg_op = 'INSERT' or new.price_kzt is distinct from old.price_kzt) then
    insert into price_history (product_id, price_kzt) values (new.id, new.price_kzt);
  end if;
  return new;
end $$;

-- разбор спецификаций подбирает только товары с ценой; без цены позицию смотрит менеджер
create or replace function spec_candidates(p_queries text[], p_limit int default 6)
returns table (q int, product_id uuid, sku text, name text, spec text, unit text,
               price_kzt numeric, in_stock boolean, attrs text, rank real)
language sql stable security invoker set search_path = public as $$
  with qs as (
    select i::int as q,
           nullif(replace(plainto_tsquery('russian', left(t, 300))::text, ' & ', ' | '), '')::tsquery as tq
    from unnest(p_queries[1:300]) with ordinality as u(t, i)
  )
  select qs.q, p.id, p.sku, p.name, p.spec, p.unit, p.price_kzt, p.in_stock,
         (select string_agg(a.name || ': ' || coalesce(o.label, pa.value), ', ' order by a.sort)
            from product_attributes pa
            join attributes a on a.id = pa.attribute_id
            left join attribute_options o on o.attribute_id = pa.attribute_id and o.value = pa.value
           where pa.product_id = p.id) as attrs,
         r.rank
  from qs
  cross join lateral (
    select pr.id, ts_rank(pr.search, qs.tq) as rank
    from products pr
    where qs.tq is not null and pr.is_active and pr.price_kzt > 0 and pr.search @@ qs.tq
    order by ts_rank(pr.search, qs.tq) desc, pr.in_stock desc
    limit least(greatest(p_limit, 1), 12)
  ) r
  join products p on p.id = r.id
  order by qs.q, r.rank desc;
$$;

-- сначала товары с ценой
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
  order by (p.price_kzt > 0) desc, p.in_stock desc, p.name, p.id
  limit least(greatest(p_limit, 1), 100) offset greatest(p_offset, 0)
$$;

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
  order by (p.price_kzt > 0) desc, p.in_stock desc, p.name
  limit 200
$$;
