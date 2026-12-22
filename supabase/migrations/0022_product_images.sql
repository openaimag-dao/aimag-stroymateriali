-- Фото товаров: путь в открытом хранилище product-images; загружает только персонал.
alter table products add column if not exists image_path text;
grant select (image_path) on products to authenticated;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('product-images', 'product-images', true, 3145728, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

create policy product_images_staff_insert on storage.objects for insert to authenticated
  with check (bucket_id = 'product-images' and is_staff());
create policy product_images_staff_update on storage.objects for update to authenticated
  using (bucket_id = 'product-images' and is_staff());
create policy product_images_staff_delete on storage.objects for delete to authenticated
  using (bucket_id = 'product-images' and is_staff());

-- Фото для каталога и карточек (гостям тоже): только id и путь.
create or replace function catalog_images(p_ids uuid[])
returns table (id uuid, image_path text)
language sql stable security definer set search_path = public as $$
  select p.id, p.image_path from products p
  where p.is_active and p.image_path is not null and p.id = any (p_ids[1:1000])
$$;
revoke all on function catalog_images(uuid[]) from public;
grant execute on function catalog_images(uuid[]) to anon, authenticated;
