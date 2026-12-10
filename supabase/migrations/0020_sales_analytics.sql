-- Аналитика продаж для админки за последние p_days дней (по времени Алматы).
-- КП и счета — по дате создания, оплаты — по paid_at; отменённые счета не считаются.
create or replace function staff_sales_analytics(p_days int default 30) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare
  v_days  int := least(greatest(coalesce(p_days, 30), 1), 366);
  v_from  date := (now() at time zone 'Asia/Almaty')::date - (v_days - 1);
  v_since timestamptz := v_from::timestamp at time zone 'Asia/Almaty';
  v_paid  text[] := array['paid', 'shipped', 'delivered'];
  v_out   jsonb;
begin
  if not is_staff() then raise exception 'not_staff'; end if;

  with q as (select * from quotes where created_at >= v_since),
       o as (select * from orders where created_at >= v_since and status <> 'cancelled'),
       p as (select * from orders where status = any (v_paid) and coalesce(paid_at, created_at) >= v_since),
       days as (select generate_series(v_from, v_from + (v_days - 1), interval '1 day')::date d)
  select jsonb_build_object(
    'from', v_from,
    'days', v_days,
    'totals', jsonb_build_object(
      'quotes', (select count(*) from q),
      'quotes_sum', (select coalesce(sum(total_kzt), 0) from q),
      'invoices', (select count(*) from o),
      'invoices_sum', (select coalesce(sum(total_kzt), 0) from o),
      'paid', (select count(*) from p),
      'paid_sum', (select coalesce(sum(total_kzt), 0) from p),
      'awaiting_sum', (select coalesce(sum(total_kzt), 0) from orders where status = 'awaiting_payment'),
      'new_companies', (select count(*) from companies where created_at >= v_since),
      'conversion_pct', (select case when count(*) = 0 then null
                                     else round(100.0 * count(*) filter (where exists (select 1 from orders x where x.quote_id = q.id and x.status <> 'cancelled')) / count(*), 1) end
                           from q)
    ),
    'daily', (select coalesce(jsonb_agg(jsonb_build_object(
                  'day', d,
                  'invoices_sum', (select coalesce(sum(total_kzt), 0) from o where (o.created_at at time zone 'Asia/Almaty')::date = d),
                  'paid_sum', (select coalesce(sum(total_kzt), 0) from p where (coalesce(p.paid_at, p.created_at) at time zone 'Asia/Almaty')::date = d)
                ) order by d), '[]'::jsonb) from days),
    'top_products', (select coalesce(jsonb_agg(t order by t.sum_kzt desc), '[]'::jsonb) from (
        select qi.name, qi.unit, sum(qi.qty) qty, round(sum(qi.qty * qi.price_kzt)) sum_kzt
        from o join quote_items qi on qi.quote_id = o.quote_id
        group by qi.name, qi.unit order by sum(qi.qty * qi.price_kzt) desc limit 10) t),
    'top_clients', (select coalesce(jsonb_agg(t order by t.sum_kzt desc), '[]'::jsonb) from (
        select trim(coalesce(c.legal_form, '') || ' ' || c.name) company, count(*) orders, sum(o.total_kzt) sum_kzt
        from o join companies c on c.id = o.company_id
        group by c.id, c.legal_form, c.name order by sum(o.total_kzt) desc limit 10) t)
  ) into v_out;
  return v_out;
end $$;
revoke all on function staff_sales_analytics(int) from public, anon;
grant execute on function staff_sales_analytics(int) to authenticated;
