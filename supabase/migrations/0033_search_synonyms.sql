-- Поиск понимает, как пишут покупатели: «ф12», «16 ампер», «пеноплекс», «осб», «ппр», «брус 100х100».
-- Замены делаются только в запросе, поэтому названия товаров и индекс пересобирать не нужно.
create or replace function search_query_norm(p text) returns text
language sql immutable as $$
  select search_norm(
    regexp_replace(
      regexp_replace(
        regexp_replace(
          regexp_replace(
            regexp_replace(
              regexp_replace(
                regexp_replace(
                  regexp_replace(replace(lower(coalesce(p, '')), 'ё', 'е'),
                    '\m(диаметр|диам\.?|ф|ø)\s*(?=[0-9])', '', 'g'),
                  '([0-9])\s*(ампер[а-я]*|амп)\M', '\1а', 'g'),
                'шурупав', 'шуруповерт ', 'g'),
              'шуруповерт ерт', 'шуруповерт', 'g'),
            'пеноплекс', 'пеноплэкс', 'g'),
          '\mэппс\M', 'экструдированный пенополистирол', 'g'),
        '\mосб\M', 'osb', 'g'),
      '\m(ппр|ppr)\M|(?<=труба )пп\M', 'полипропилен', 'g')
  )
$$;

create or replace function catalog_search_public(p_q text)
returns table (id uuid, name text, spec text, unit text, price_kzt numeric, in_stock boolean, lead_time_days int, tiers jsonb)
language sql stable security definer set search_path = public as $$
  with t as materialized (
    select case
             -- «100x100» находит и «100x100x6000»: размер можно указать не целиком
             when tok ~ '^[0-9.]+x' then '(^|[^0-9.x])' || replace(tok, '.', '\.') || '($|[^0-9.]|\.($|[^0-9]))'
             when tok ~ '^[0-9]' then '(^|[^0-9.x])' || replace(tok, '.', '\.') || '($|[^0-9x]|\.($|[^0-9]))'
             -- цоколь E27/E14 в каталоге набран и латиницей, и кириллицей
             when tok ~ '^[еe][0-9]+$' then '(^|[^а-яa-z])[еe]' || substr(tok, 2) || '($|[^0-9])'
             else '(^|[^а-яa-z])' || replace(tok, '.', '\.') end as re,
           case when tok ~ '^[0-9]' then null
                when tok ~ '^[еe][0-9]+$' then null
                when tok = 'лампочка' then plainto_tsquery('russian', 'лампа')
                else plainto_tsquery('russian', tok) end as tsq
    from (select rtrim(ltrim(x, '.'), '.') as tok
          from regexp_split_to_table(regexp_replace(search_query_norm(p_q), '([0-9])(мм|кг)\M', '\1 \2', 'g'), '[^а-яa-z0-9.]+') x) s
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
notify pgrst, 'reload schema';
