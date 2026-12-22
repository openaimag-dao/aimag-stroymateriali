-- Реквизиты, печать и подпись продавца — не для всех зарегистрировавшихся.
-- Банковские реквизиты и счёт видят только сотрудники и участники компаний, которые одобрил менеджер.
-- Файлы печати и подписи читают только сотрудники.
alter table companies add column if not exists docs_approved boolean not null default false;

create or replace function can_see_requisites() returns boolean
language sql stable security definer set search_path = public as $$
  select is_staff() or exists (select 1 from companies c where c.docs_approved and c.id in (select my_company_ids()));
$$;
revoke all on function can_see_requisites() from public, anon;
grant execute on function can_see_requisites() to authenticated;

drop policy if exists sellers_read on sellers;
create policy sellers_read on sellers for select to authenticated using (can_see_requisites());
revoke select on sellers from anon;

drop policy if exists branding_read on storage.objects;
create policy branding_read on storage.objects for select to authenticated using (bucket_id = 'branding' and is_staff());

create or replace function require_approved_company() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if not is_staff() and not exists (select 1 from companies where id = new.company_id and docs_approved) then
    raise exception 'company_not_approved';
  end if;
  return new;
end $$;
revoke all on function require_approved_company() from public, anon, authenticated;
drop trigger if exists orders_require_approved on orders;
create trigger orders_require_approved before insert on orders for each row execute function require_approved_company();
