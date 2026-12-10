-- Отзывы покупателей: только по доставленному заказу своей компании, один отзыв на заказ.
-- На сайт попадают после одобрения персоналом. Покупатель виден как «Имя, ТОО «…»».
create table reviews (
  id           uuid primary key default gen_random_uuid(),
  order_id     uuid unique not null references orders(id) on delete cascade,
  company_id   uuid not null references companies(id) on delete cascade,
  author_id    uuid references auth.users(id) on delete set null,
  author_name  text not null check (length(author_name) between 2 and 80),
  rating       smallint not null check (rating between 1 and 5),
  body         text not null check (length(body) between 10 and 2000),
  status       text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  created_at   timestamptz not null default now(),
  moderated_at timestamptz
);
create index reviews_public_idx on reviews (created_at desc) where status = 'approved';

alter table reviews enable row level security;
create policy reviews_own on reviews for select to authenticated
  using (company_id in (select my_company_ids()) or is_staff());
create policy reviews_staff on reviews for all to authenticated using (is_staff()) with check (is_staff());

-- Оставить отзыв: заказ своей компании в статусе «Доставлен».
create or replace function submit_review(p_order_id uuid, p_rating int, p_body text) returns uuid
language plpgsql security definer set search_path = public as $$
declare
  v_order orders%rowtype;
  v_name  text;
  v_id    uuid;
begin
  if auth.uid() is null then raise exception 'not_authenticated'; end if;
  select * into v_order from orders
   where id = p_order_id and company_id in (select my_company_ids());
  if not found then raise exception 'order_not_found'; end if;
  if v_order.status <> 'delivered' then raise exception 'order_not_delivered'; end if;
  if p_rating is null or p_rating < 1 or p_rating > 5 then raise exception 'bad_rating'; end if;
  if length(trim(coalesce(p_body, ''))) < 10 then raise exception 'body_too_short'; end if;
  if exists (select 1 from reviews where order_id = p_order_id) then raise exception 'already_reviewed'; end if;

  select left(split_part(trim(m.full_name), ' ', 1) || ', ' ||
              coalesce(nullif(trim(coalesce(c.legal_form, '') || ' «' || c.name || '»'), ''), c.name), 80)
    into v_name
    from company_members m join companies c on c.id = m.company_id
   where m.user_id = auth.uid() and m.company_id = v_order.company_id;

  insert into reviews (order_id, company_id, author_id, author_name, rating, body)
  values (p_order_id, v_order.company_id, auth.uid(), coalesce(v_name, 'Покупатель'), p_rating, left(trim(p_body), 2000))
  returning id into v_id;
  return v_id;
end $$;
revoke all on function submit_review(uuid, int, text) from public, anon;
grant execute on function submit_review(uuid, int, text) to authenticated;

-- Одобренные отзывы для сайта (гостям тоже).
create or replace function reviews_public(p_limit int default 50)
returns table (id uuid, author_name text, rating smallint, body text, created_at timestamptz)
language sql stable security definer set search_path = public as $$
  select r.id, r.author_name, r.rating, r.body, r.created_at
  from reviews r where r.status = 'approved'
  order by r.created_at desc
  limit least(greatest(coalesce(p_limit, 50), 1), 200)
$$;
revoke all on function reviews_public(int) from public;
grant execute on function reviews_public(int) to anon, authenticated;

-- Модерация: одобрить или отклонить.
create or replace function staff_moderate_review(p_review_id uuid, p_status text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not is_staff() then raise exception 'not_staff'; end if;
  if p_status not in ('approved', 'rejected', 'pending') then raise exception 'bad_status'; end if;
  update reviews set status = p_status, moderated_at = now() where id = p_review_id;
  if not found then raise exception 'review_not_found'; end if;
end $$;
revoke all on function staff_moderate_review(uuid, text) from public, anon;
grant execute on function staff_moderate_review(uuid, text) to authenticated;
