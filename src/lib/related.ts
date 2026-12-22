import "server-only";
import { getSupabase } from "@/lib/supabase/server";
import { getCategoryTree } from "@/lib/catalog";
import { getProductImages } from "@/lib/product-images";

export type RelatedProduct = { id: string; name: string; unit: string; priceKzt: number; imagePath: string | null };

/** Соседние товары раздела; если их мало — из всего родительского раздела. */
export async function getRelated(categorySlug: string, excludeId: string, limit = 4): Promise<RelatedProduct[]> {
  const supabase = await getSupabase();
  if (!supabase) return [];
  const tree = await getCategoryTree();
  const category = tree.find((c) => c.slug === categorySlug);
  if (!category || category.id < 0) return [];

  async function load(ids: number[]) {
    // по несколько товаров каждого вида, не весь раздел: в нём могут быть тысячи позиций
    const [grouped, loose] = await Promise.all([
      supabase!.rpc("catalog_grouped_public", { p_category_ids: ids }).range(0, 19),
      supabase!.rpc("catalog_loose_public", { p_category_ids: ids, p_limit: 20, p_offset: 0 }),
    ]);
    const rows = [...((grouped.data ?? []) as Record<string, unknown>[]), ...((loose.data ?? []) as Record<string, unknown>[])];
    return rows.filter((r) => r.id !== excludeId);
  }

  let rows = await load([category.id]);
  if (rows.length < limit && category.parentId) {
    const wider = await load([category.parentId, ...tree.filter((c) => c.parentId === category.parentId).map((c) => c.id)]);
    const seen = new Set(rows.map((r) => r.id));
    rows = [...rows, ...wider.filter((r) => !seen.has(r.id))];
  }
  rows = rows.slice(0, limit);
  const images = await getProductImages(rows.map((r) => r.id as string));
  return rows.map((r) => ({
    id: r.id as string,
    name: r.name as string,
    unit: r.unit as string,
    priceKzt: Number(r.price_kzt),
    imagePath: images.get(r.id as string) ?? null,
  }));
}
