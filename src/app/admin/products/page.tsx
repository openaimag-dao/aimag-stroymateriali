import Link from "next/link";
import { likeEscape, searchWords } from "@/lib/photo-file";
import { formatTenge, isOnRequest, ON_REQUEST } from "@/lib/money";
import { parsePage } from "@/lib/paging";
import { requireStaff } from "@/lib/staff";

const PER_PAGE = 50;

export default async function AdminProductsPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const params = await searchParams;
  const q = String(params.q ?? "").trim().slice(0, 100);
  const category = /^\d+$/.test(String(params.category ?? "")) ? String(params.category) : "";
  const page = parsePage(params.page);
  const { supabase } = await requireStaff();

  let query = supabase.from("products").select("id, sku, name, unit, price_kzt, is_active", { count: "exact" });
  if (category) query = query.eq("category_id", Number(category));
  for (const w of searchWords(q)) query = query.ilike("name", `%${likeEscape(w)}%`);

  const [found, cats] = await Promise.all([
    query.order("name").range((page - 1) * PER_PAGE, page * PER_PAGE - 1),
    supabase.from("categories").select("id, name, parent_id").order("name"),
  ]);
  const pages = Math.max(1, Math.ceil((found.count ?? 0) / PER_PAGE));
  const href = (n: number) => `/admin/products?${new URLSearchParams({ q, category, page: String(n) })}`;
  const parents = new Set((cats.data ?? []).map((c) => c.parent_id));

  return (
    <>
      <h1 className="font-display text-[28px] font-semibold">Товары</h1>
      <form className="card flex flex-wrap items-end gap-3 p-5">
        <label className="flex min-w-0 flex-[1_1_220px] flex-col gap-1 text-sm">
          Название
          <input name="q" defaultValue={q} placeholder="арматура 12" className="field" />
        </label>
        <label className="flex flex-col gap-1 text-sm">
          Раздел
          <select name="category" defaultValue={category} className="field">
            <option value="">Все разделы</option>
            {(cats.data ?? [])
              .filter((c) => !parents.has(c.id))
              .map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
          </select>
        </label>
        <button className="btn-signal">Найти</button>
      </form>

      <p className="text-sm text-muted-foreground">Найдено: {found.count ?? 0}</p>
      {found.error && <p role="alert" className="rounded-lg bg-amber-50 p-4 text-amber-900">Не удалось загрузить товары.</p>}
      <ul className="card divide-y">
        {(found.data ?? []).map((p) => (
          <li key={p.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 p-4">
            <div className="min-w-0 flex-[1_1_240px]">
              {p.is_active ? (
                <Link href={`/product/${p.id}`} className="font-semibold hover:underline">{p.name}</Link>
              ) : (
                <span className="font-semibold text-muted-foreground">{p.name} — скрыт</span>
              )}
              <div className="text-[13px] text-muted-foreground">{p.sku}</div>
            </div>
            <span className="tabular-nums">
              {isOnRequest(Number(p.price_kzt)) ? ON_REQUEST : `${formatTenge(Number(p.price_kzt))}/${p.unit}`}
            </span>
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
