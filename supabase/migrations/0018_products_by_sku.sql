-- Публичные поля товаров по артикулам — для калькуляторов, которым нужны конкретные позиции
-- (ГКЛ, профиль, саморезы, штукатурка). Закупочные данные не отдаются.
create or replace function catalog_products_by_sku(p_skus text[])
returns table (id uuid, sku text, name text, unit text, price_kzt numeric, in_stock boolean, lead_time_days int)
language sql stable security definer set search_path = public as $$
  select p.id, p.sku, p.name, p.unit, p.price_kzt, p.in_stock, p.lead_time_days
  from products p
  where p.is_active and p.sku = any (p_skus[1:50])
$$;
revoke all on function catalog_products_by_sku(text[]) from public;
grant execute on function catalog_products_by_sku(text[]) to anon, authenticated;
