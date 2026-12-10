import type { Metadata } from "next";
import { loadCalcProducts } from "@/lib/calc-products";
import { WALL_SKUS } from "@/lib/walls-calc";
import { WallsCalculator } from "@/components/calc/walls-calculator";

export const metadata: Metadata = {
  title: "Калькулятор гипсокартона и штукатурки",
  description:
    "Рассчитайте гипсокартон, профили ПП и ПН, подвесы, саморезы, шпаклёвку, штукатурку и грунтовку по размерам стен. Цены с НДС, оптом в Шымкенте.",
  alternates: { canonical: "/calc/walls" },
};
export const dynamic = "force-dynamic";

export default async function WallsCalcPage() {
  const products = await loadCalcProducts(WALL_SKUS);
  return (
    <div className="container flex flex-col gap-6 py-8">
      <div className="flex max-w-[760px] flex-col gap-2.5">
        <h1 className="font-display text-[34px] font-semibold tracking-tight">Калькулятор гипсокартона и штукатурки</h1>
        <p className="text-[17px] leading-relaxed text-steel-500">
          Укажите длину и высоту стен. Посчитаем листы, профили, подвесы, крепёж, шпаклёвку с серпянкой, штукатурку и грунтовку. Весь список можно сразу положить
          в корзину, точный раскрой сделает менеджер в КП.
        </p>
      </div>
      <WallsCalculator products={products} />
    </div>
  );
}
