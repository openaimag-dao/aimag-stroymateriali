-- Порядок в поиске: сначала товары, название которых начинается с запроса («кабель» — это кабель, а не «вывод кабеля»).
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
  ),
  -- первое слово запроса: товары, чьё название с него начинается, идут первыми
  w as materialized (
    select replace(case when tok = 'лампочка' then 'лампа' else tok end, '.', '\.') as word
    from (select rtrim(ltrim((regexp_split_to_array(ltrim(search_query_norm(p_q)), '[^а-яa-z0-9.]+'))[1], '.'), '.') as tok) f
    where tok ~ '^[а-яa-z]{2}'
  )
  select p.id, p.name, p.spec, p.unit, p.price_kzt, p.in_stock, p.lead_time_days,
         coalesce((select jsonb_agg(jsonb_build_object('min_qty', pt.min_qty, 'price_kzt', pt.price_kzt) order by pt.min_qty)
                     from price_tiers pt where pt.product_id = p.id), '[]'::jsonb)
  from products p
  where p.is_active
    and exists (select 1 from t)
    and not exists (select 1 from t where not (p.search_doc ~ t.re or coalesce(p.search_vec @@ t.tsq, false)))
  order by
    -- search_doc начинается с названия: «кабель …» выше «кабель-канала», тот выше «вывода кабеля»
    coalesce((select case when p.search_doc ~ ('^' || w.word || '($|[^а-яa-z-])') then 0
                          when p.search_doc ~ ('^' || w.word) then 1
                          else 2 end from w), 2),
    (p.price_kzt > 0) desc, p.in_stock desc, p.name
  limit 200
$$;
notify pgrst, 'reload schema';
