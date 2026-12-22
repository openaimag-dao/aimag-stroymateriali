-- Названия и разделы товаров без своего фото — чтобы подобрать им фото для примера (эти данные и так видны в каталоге).
create or replace function catalog_photo_hints(p_ids uuid[])
returns table (id uuid, name text, slug text, parent_slug text)
language sql stable security definer set search_path = public as $$
  select p.id, p.name, c.slug, pc.slug
  from products p
  join categories c on c.id = p.category_id
  left join categories pc on pc.id = c.parent_id
  where p.is_active and p.image_path is null and p.id = any (p_ids[1:1000])
$$;
revoke all on function catalog_photo_hints(uuid[]) from public;
grant execute on function catalog_photo_hints(uuid[]) to anon, authenticated;
notify pgrst, 'reload schema';
