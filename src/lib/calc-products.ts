import "server-only";
import { getSupabase } from "@/lib/supabase/server";
import type { CalcLineProduct } from "@/components/calc/calc-ui";

/** Публичные поля товаров калькулятора по артикулам: { ключ → товар }. Нет товара — нет ключа. */
export async function loadCalcProducts<K extends string>(skus: Record<K, string>): Promise<Partial<Record<K, CalcLineProduct>>> {
  const supabase = await getSupabase();
  if (!supabase) return {};
  const { data, error } = await supabase.rpc("catalog_products_by_sku", { p_skus: Object.values(skus) });
  if (error || !data) return {};
  const bySku = new Map(
    (data as { id: string; sku: string; name: string; unit: string; price_kzt: number | string }[]).map((r) => [r.sku, r]),
  );
  const out: Partial<Record<K, CalcLineProduct>> = {};
  for (const [key, sku] of Object.entries(skus) as [K, string][]) {
    const r = bySku.get(sku);
    if (r && Number(r.price_kzt) > 0) out[key] = { id: r.id, name: r.name, unit: r.unit, priceKzt: Number(r.price_kzt) };
  }
  return out;
}
