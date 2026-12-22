-- Поиск по каталогу понимает обычные написания: «3х2,5», «3*2.5», «профлист», «минвата», «кнауф».
create or replace function search_norm(p text) returns text
language sql immutable as $$
  select regexp_replace(
           regexp_replace(
             regexp_replace(
               regexp_replace(
                 replace(replace(replace(replace(replace(replace(lower(coalesce(p, '')), 'ё', 'е'),
                   'профлист', 'профнастил'), 'профнастиль', 'профнастил'), 'минвата', 'минеральная вата'),
                   'гипрок', 'гипсокартон'), 'кнауф', 'knauf'),
                 '([0-9]),([0-9])', '\1.\2', 'g'),
               '([0-9])\s*[хx×*]\s*(?=[0-9])', '\1x', 'g'),
             '\mc(?=[0-9])', 'с', 'g'),
           '\mm(?=[0-9])', 'м', 'g')
$$;

-- Каждое слово запроса должно найтись: с начала слова или по русской морфологии; числа — целиком.
create or replace function search_matches(p_doc text, p_q text) returns boolean
language sql immutable as $$
  with d as (select search_norm(p_doc) as doc),
       t as (
         select rtrim(ltrim(x, '.'), '.') as tok
         from regexp_split_to_table(regexp_replace(search_norm(p_q), '([0-9])(мм|кг)\M', '\1 \2', 'g'), '[^а-яa-z0-9.]+') x
       )
  select count(*) > 0 and bool_and(
           case
             when t.tok ~ '^[0-9]' then d.doc ~ ('(^|[^0-9.x])' || replace(t.tok, '.', '\.') || '($|[^0-9x]|\.($|[^0-9]))')
             else d.doc ~ ('(^|[^а-яa-z])' || replace(t.tok, '.', '\.'))
               or to_tsvector('russian', d.doc) @@ plainto_tsquery('russian', t.tok)
           end)
  from t, d where t.tok <> ''
$$;

create or replace function catalog_search_public(p_q text)
returns table (id uuid, name text, spec text, unit text, price_kzt numeric, in_stock boolean, lead_time_days int, tiers jsonb)
language sql stable security definer set search_path = public as $$
  select p.id, p.name, p.spec, p.unit, p.price_kzt, p.in_stock, p.lead_time_days,
         coalesce((select jsonb_agg(jsonb_build_object('min_qty', t.min_qty, 'price_kzt', t.price_kzt) order by t.min_qty)
                     from price_tiers t where t.product_id = p.id), '[]'::jsonb)
  from products p
  where p.is_active and length(trim(coalesce(p_q, ''))) between 1 and 200
    and search_matches(p.name || ' ' || coalesce(p.spec, '') || ' ' || p.sku, p_q)
  order by p.in_stock desc, p.name
  limit 200
$$;
