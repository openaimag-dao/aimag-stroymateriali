import Link from "next/link";
import { likeEscape, searchWords } from "@/lib/photo-file";
import { parsePage } from "@/lib/paging";
import { requireStaff } from "@/lib/staff";
import { ProductImage } from "@/components/catalog/product-image";
import { BulkUpload, FoundUpload, PhotoUpload } from "./photo-upload";

const PER_PAGE = 50;

export default async function PhotosPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const params = await searchParams;
  const q = String(params.q ?? "").trim().slice(0, 100);
  const category = /^[0-9a-f-]{36}$/i.test(String(params.category ?? "")) ? String(params.category) : "";
  const page = parsePage(params.page);
  const { supabase } = await requireStaff();

  let query = supabase
    .from("products")
    .select("id, sku, name, group_id, image_path", { count: "exact" })
    .eq("is_active", true)
    .is("image_path", null);
  if (category) query = query.eq("category_id", category);
  for (const w of searchWords(q)) query = query.ilike("name", `%${likeEscape(w)}%`);
  // показываем товары без фото, а при поиске — ещё и уже загруженные, чтобы фото можно было заменить
  let listQuery = supabase.from("products").select("id, sku, name, group_id, image_path", { count: "exact" }).eq("is_active", true);
  if (category) listQuery = listQuery.eq("category_id", category);
  for (const w of searchWords(q)) listQuery = listQuery.ilike("name", `%${likeEscape(w)}%`);

  const [without, found, cats, total] = await Promise.all([
    query.limit(1),
    listQuery
      .order("image_path", { ascending: true, nullsFirst: true })
      .order("name")
      .range((page - 1) * PER_PAGE, page * PER_PAGE - 1),
    supabase.from("categories").select("id, name, parent_id").order("name"),
    supabase.from("products").select("id", { count: "exact", head: true }).eq("is_active", true),
  ]);

  const list = found.data ?? [];
  const pages = Math.max(1, Math.ceil((found.count ?? 0) / PER_PAGE));
  const href = (n: number) => `/admin/photos?${new URLSearchParams({ q, category, page: String(n) })}`;
  const parents = new Set((cats.data ?? []).map((c) => c.parent_id));
  const leaves = (cats.data ?? []).filter((c) => !parents.has(c.id));

  return (
    <>
      <div>
        <h1 className="font-display text-2xl font-semibold">Фото товаров</h1>
        <p className="text-sm text-muted-foreground">
          В каталоге {total.count ?? 0} товаров. Пока фото нет, на сайте показывается рисунок. Снимайте прямо с телефона — фото уменьшается
          само. Фото от поставщика используйте, только если он разрешил.
        </p>
      </div>

      <form className="card flex flex-wrap items-end gap-3 p-5">
        <label className="flex min-w-0 flex-[1_1_220px] flex-col gap-1 text-sm">
          Название
          <input name="q" defaultValue={q} placeholder="саморез кровельный" className="field" />
        </label>
        <label className="flex flex-col gap-1 text-sm">
          Раздел
          <select name="category" defaultValue={category} className="field">
            <option value="">Все разделы</option>
            {leaves.map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
        </label>
        <button className="btn-signal">Найти</button>
      </form>

      {(q || category) && (without.count ?? 0) > 0 && (
        <FoundUpload key={`${q}|${category}`} q={q} category={category} count={without.count ?? 0} />
      )}
      <BulkUpload />

      <p className="text-sm text-muted-foreground">
        Найдено: {found.count ?? 0}, без фото: {without.count ?? 0}.
      </p>
      <ul className="flex flex-col gap-3">
        {list.map((p) => (
          <li key={p.id} className="card flex flex-wrap items-center gap-4 p-4">
            <ProductImage name={p.name} path={p.image_path} className="h-[72px] w-24 rounded-lg" />
            <div className="min-w-0 flex-[1_1_220px]">
              <div className="font-semibold">{p.name}</div>
              <div className="text-[13px] text-muted-foreground">{p.sku}</div>
            </div>
            <PhotoUpload productId={p.id} groupId={p.group_id} name={p.name} />
          </li>
        ))}
      </ul>
      {pages > 1 && (
        <nav aria-label="Страницы" className="flex flex-wrap items-center gap-3 text-sm">
          {page > 1 && <Link href={href(page - 1)} className="btn-outline">← Назад</Link>}
          <span>Страница {page} из {pages}</span>
          {page < pages && <Link href={href(page + 1)} className="btn-outline">Дальше →</Link>}
        </nav>
      )}
    </>
  );
}
