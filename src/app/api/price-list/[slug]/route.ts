import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { priceListWorkbook, type PriceRow } from "@/lib/price-list";
import { isSupabaseConfigured, supabaseAnonKey, supabaseUrl } from "@/lib/supabase/env";

export const maxDuration = 60;

type Category = { id: number; parent_id: number | null; slug: string; name: string };
type Raw = { id: string; name: string; unit: string; price_kzt: number | string; in_stock: boolean; tiers: { min_qty: number; price_kzt: number }[]; total?: number };

const PAGE = 100;

/** Все товары раздела теми же публичными функциями, что и страницы каталога для гостя. */
async function sectionRows(supabase: SupabaseClient, c: Category): Promise<PriceRow[]> {
  const loose = (offset: number) => supabase.rpc("catalog_loose_public", { p_category_ids: [c.id], p_limit: PAGE, p_offset: offset });
  const [grouped, first] = await Promise.all([supabase.rpc("catalog_grouped_public", { p_category_ids: [c.id] }), loose(0)]);
  if (grouped.error || first.error) throw new Error(grouped.error?.message ?? first.error?.message);

  const rows = [...((grouped.data ?? []) as Raw[]), ...((first.data ?? []) as Raw[])];
  const total = Number((first.data as Raw[] | null)?.[0]?.total ?? 0);
  const offsets = Array.from({ length: Math.max(Math.ceil(total / PAGE) - 1, 0) }, (_, i) => (i + 1) * PAGE);
  for (let i = 0; i < offsets.length; i += 8) {
    const pages = await Promise.all(offsets.slice(i, i + 8).map(loose));
    for (const page of pages) {
      if (page.error) throw new Error(page.error.message);
      rows.push(...((page.data ?? []) as Raw[]));
    }
  }
  return rows.map((r) => ({
    section: c.name,
    id: r.id,
    name: r.name,
    unit: r.unit,
    priceKzt: Number(r.price_kzt),
    inStock: r.in_stock,
    tiers: (r.tiers ?? []).map((t) => ({ minQty: Number(t.min_qty), priceKzt: Number(t.price_kzt) })),
  }));
}

export async function GET(_req: Request, { params }: { params: Promise<{ slug: string }> }) {
  if (!isSupabaseConfigured()) return new Response("Каталог недоступен", { status: 503 });
  const { slug } = await params;
  const supabase = createClient(supabaseUrl, supabaseAnonKey, { auth: { persistSession: false } });
  const { data, error } = await supabase.from("categories").select("id, parent_id, slug, name").order("sort");
  if (error) return new Response("Не удалось собрать прайс", { status: 500 });
  const tree = (data ?? []) as Category[];
  const category = tree.find((c) => c.slug === slug);
  if (!category) return new Response("Раздел не найден", { status: 404 });

  try {
    const rows: PriceRow[] = [];
    for (const c of [category, ...tree.filter((x) => x.parent_id === category.id)]) rows.push(...(await sectionRows(supabase, c)));
    const date = new Date().toLocaleDateString("ru-RU", { timeZone: "Asia/Almaty" });
    const file = await priceListWorkbook(category.name, date, rows);
    return new Response(file, {
      headers: {
        "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": `attachment; filename="price-${category.slug}.xlsx"`,
        // файл одинаков для всех: час отдаётся из кэша, чтобы не собирать его на каждый клик
        "Cache-Control": "public, max-age=300, s-maxage=3600",
      },
    });
  } catch (e) {
    console.error("price-list", slug, e instanceof Error ? e.message : e);
    return new Response("Не удалось собрать прайс", { status: 500 });
  }
}
