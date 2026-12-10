import type { Metadata } from "next";
import { loadCalcProducts } from "@/lib/calc-products";
import { FOUNDATION_SKUS } from "@/lib/foundation-calc";
import { FoundationCalculator } from "@/components/calc/foundation-calculator";

export const metadata: Metadata = {
  title: "Калькулятор фундамента — бетон, цемент, арматура",
  description:
    "Рассчитайте бетон, цемент, щебень, песок и арматуру для ленточного фундамента или плиты. Цены с НДС, оптом в Шымкенте.",
  alternates: { canonical: "/calc/foundation" },
};
export const dynamic = "force-dynamic";

export default async function FoundationCalcPage() {
  const products = await loadCalcProducts(FOUNDATION_SKUS);
  return (
    <div className="container flex flex-col gap-6 py-8">
      <div className="flex max-w-[760px] flex-col gap-2.5">
        <h1 className="font-display text-[34px] font-semibold tracking-tight">Калькулятор фундамента</h1>
        <p className="text-[17px] leading-relaxed text-steel-500">
          Ленточный фундамент или плита: посчитаем бетон, цемент, щебень и песок для замеса и арматуру по типовой схеме. Цемент и
          арматуру можно сразу положить в корзину, бетон с миксером и инертные материалы подберёт менеджер.
        </p>
      </div>
      <FoundationCalculator products={products} />
    </div>
  );
}
