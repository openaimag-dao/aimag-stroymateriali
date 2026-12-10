-- Продавец по умолчанию в КП и счетах — ИП Bereke (решение 10.12.2026).
-- Раньше код продавца был зашит в функциях ('aimag'). Теперь он в одном месте:
-- default_seller_id(). Сменить продавца по умолчанию = поправить эту функцию.
-- Банковские реквизиты, Кбе, печать и подпись по-прежнему вносятся в админке
-- (/admin/sellers), а не в код: репозиторий публичный.

update sellers set name = 'ИП Bereke' where code = 'bereke';

create or replace function default_seller_id() returns smallint
language sql stable security definer set search_path = public as $$
  select id from sellers where code = 'bereke'
$$;
revoke all on function default_seller_id() from public, anon, authenticated;

-- ── КП для компании (из 0008), продавец — default_seller_id() ─
create or replace function quote_for_company(
  p_company uuid,
  p_items jsonb,
  p_delivery_method text,
  p_delivery_city text,
  p_delivery_address text,
  p_source text
) returns uuid
language plpgsql security definer set search_path = public as $$
declare
  v_discount numeric;
  v_seller   smallint;
  v_quote    uuid;
  v_goods    numeric := 0;
  v_line     int := 0;
  v_item     jsonb;
  v_qty      numeric;
  v_p        products%rowtype;
  v_price    numeric;
begin
  if p_delivery_method not in ('pickup','city','intercity') then raise exception 'bad_delivery'; end if;
  if jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 then raise exception 'empty_cart'; end if;
  if jsonb_array_length(p_items) > 200 then raise exception 'too_many_lines'; end if;

  select personal_discount_pct into v_discount from companies where id = p_company;
  if not found then raise exception 'no_company'; end if;

  v_seller := default_seller_id();

  insert into quotes (number, company_id, seller_id, delivery_method, delivery_city, delivery_address, source, created_by)
  values (next_doc_number('quote'), p_company, v_seller, p_delivery_method,
          left(p_delivery_city, 120), left(p_delivery_address, 300), p_source, auth.uid())
  returning id into v_quote;

  for v_item in select * from jsonb_array_elements(p_items) loop
    v_qty := (v_item->>'qty')::numeric;
    if v_qty is null or v_qty <= 0 or v_qty > 1000000 then raise exception 'bad_qty'; end if;

    select * into v_p from products where id = (v_item->>'product_id')::uuid and is_active;
    if not found then raise exception 'product_unavailable'; end if;

    -- лучшая из оптовых цен, достигнутых по объёму, затем персональная скидка компании
    select least(v_p.price_kzt, coalesce(min(t.price_kzt), v_p.price_kzt)) into v_price
    from price_tiers t where t.product_id = v_p.id and t.min_qty <= v_qty;
    v_price := ceil(v_price * (1 - v_discount / 100));

    v_line := v_line + 1;
    insert into quote_items (quote_id, line_no, product_id, name, mark, unit, qty, price_kzt)
    values (v_quote, v_line, v_p.id, v_p.name, v_p.spec, v_p.unit, v_qty, v_price);
    v_goods := v_goods + round(v_qty * v_price);
  end loop;

  -- доставка (кроме самовывоза) добавляется менеджером после расчёта по весу и адресу
  update quotes
     set goods_kzt = v_goods,
         total_kzt = v_goods + delivery_kzt,
         vat_kzt   = round((v_goods + delivery_kzt) * 16 / 116)
   where id = v_quote;

  return v_quote;
end $$;
revoke all on function quote_for_company(uuid, jsonb, text, text, text, text) from public, anon, authenticated;

-- ── КП из корзины (из 0015), продавец — default_seller_id() ───
create or replace function create_quote(
  p_items jsonb,
  p_delivery_method text default 'pickup',
  p_delivery_city text default null,
  p_delivery_address text default null
) returns uuid
language plpgsql security definer set search_path = public as $$
declare
  v_company  uuid;
  v_discount numeric;
  v_seller   smallint;
  v_quote    uuid;
  v_goods    numeric := 0;
  v_line     int := 0;
  v_item     jsonb;
  v_qty      numeric;
  v_p        products%rowtype;
  v_price    numeric;
  v_delivery numeric := 0;
begin
  if auth.uid() is null then raise exception 'not_authenticated'; end if;
  if p_delivery_method not in ('pickup','city','intercity') then raise exception 'bad_delivery'; end if;
  if jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 then raise exception 'empty_cart'; end if;
  if jsonb_array_length(p_items) > 200 then raise exception 'too_many_lines'; end if;

  select m.company_id, c.personal_discount_pct into v_company, v_discount
  from company_members m join companies c on c.id = m.company_id
  where m.user_id = auth.uid()
  order by (m.role = 'owner') desc
  limit 1;
  if v_company is null then raise exception 'no_company'; end if;

  v_seller := default_seller_id();

  insert into quotes (number, company_id, seller_id, delivery_method, delivery_city, delivery_address, created_by)
  values (next_doc_number('quote'), v_company, v_seller, p_delivery_method,
          left(p_delivery_city, 120), left(p_delivery_address, 300), auth.uid())
  returning id into v_quote;

  for v_item in select * from jsonb_array_elements(p_items) loop
    v_qty := (v_item->>'qty')::numeric;
    if v_qty is null or v_qty <= 0 or v_qty > 1000000 then raise exception 'bad_qty'; end if;

    select * into v_p from products where id = (v_item->>'product_id')::uuid and is_active;
    if not found then raise exception 'product_unavailable'; end if;

    -- лучшая из оптовых цен, достигнутых по объёму, затем персональная скидка компании
    select least(v_p.price_kzt, coalesce(min(t.price_kzt), v_p.price_kzt)) into v_price
    from price_tiers t where t.product_id = v_p.id and t.min_qty <= v_qty;
    v_price := ceil(v_price * (1 - v_discount / 100));

    v_line := v_line + 1;
    insert into quote_items (quote_id, line_no, product_id, name, mark, unit, qty, price_kzt)
    values (v_quote, v_line, v_p.id, v_p.name, v_p.spec, v_p.unit, v_qty, v_price);
    v_goods := v_goods + round(v_qty * v_price);
  end loop;

  -- по городу — из тарифа, если у всех товаров есть вес и машина подходит; иначе (и межгород) — менеджер
  if p_delivery_method = 'city' then
    select coalesce(e.cost_kzt, 0) into v_delivery from delivery_estimate(p_items) e;
  end if;

  update quotes
     set delivery_kzt = v_delivery,
         goods_kzt = v_goods,
         total_kzt = v_goods + v_delivery,
         vat_kzt   = round((v_goods + v_delivery) * 16 / 116)
   where id = v_quote;

  return v_quote;
end $$;
