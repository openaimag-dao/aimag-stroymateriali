import type { Metadata } from "next";
import { getSupabase } from "@/lib/supabase/server";
import { WALL_SKUS, type WallProducts } from "@/lib/walls-calc";
import { WallsCalculator } from "@/components/calc/walls-calculator";

export const metadata: Metadata = {
  title: "Калькулятор гипсокартона и штукатурки",
  description:
    "Рассчитайте гипсокартон, профиль, саморезы, штукатурку и грунтовку по размерам стен. Цены с НДС, оптом в Шымкенте.",
  alternates: { canonical: "/calc/walls" },
};
export const dynamic = "force-dynamic";

async function loadProducts(): Promise<WallProducts> {
  const supabase = await getSupabase();
  if (!supabase) return {};
  const { data, error } = await supabase.rpc("catalog_products_by_sku", { p_skus: Object.values(WALL_SKUS) });
  if (error || !data) return {};
  const bySku = new Map(
    (data as { id: string; sku: string; name: string; unit: string; price_kzt: number | string }[]).map((r) => [r.sku, r]),
  );
  const out: WallProducts = {};
  for (const [key, sku] of Object.entries(WALL_SKUS) as [keyof typeof WALL_SKUS, string][]) {
    const r = bySku.get(sku);
    if (r) out[key] = { id: r.id, name: r.name, unit: r.unit, priceKzt: Number(r.price_kzt) };
  }
  return out;
}

export default async function WallsCalcPage() {
  const products = await loadProducts();
  return (
    <div className="container flex flex-col gap-6 py-8">
      <div className="flex max-w-[760px] flex-col gap-2.5">
        <h1 className="font-display text-[34px] font-semibold tracking-tight">Калькулятор гипсокартона и штукатурки</h1>
        <p className="text-[17px] leading-relaxed text-steel-500">
          Укажите длину и высоту стен. Посчитаем листы, профиль, крепёж, штукатурку и грунтовку. Весь список можно сразу положить
          в корзину, точный раскрой сделает менеджер в КП.
        </p>
      </div>
      <WallsCalculator products={products} />
    </div>
  );
}
