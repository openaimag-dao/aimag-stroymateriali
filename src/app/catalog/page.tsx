import Link from "next/link";
import type { Metadata } from "next";
import { categories } from "@/config/site";
import { listProducts } from "@/lib/catalog";
import { ProductList } from "@/components/catalog/product-list";
import { CategoryIcon } from "@/components/catalog/category-icon";
import { CategoryPhoto } from "@/components/catalog/category-photo";
import { waLink } from "@/lib/whatsapp";
import { LeadForm } from "@/components/leads/lead-form";
import { logSearch } from "@/lib/search-log";

export async function generateMetadata({ searchParams }: { searchParams: Promise<{ q?: string }> }): Promise<Metadata> {
  const { q } = await searchParams;
  // страницы поиска в индекс не нужны: их бесконечно много
  if (q) return { title: `Поиск: ${q}`, robots: { index: false, follow: true } };
  return {
    title: "Каталог стройматериалов оптом",
    description:
      "Кровля, фасад, трубы и сантехника, кабель, сухие смеси, утеплитель и металлопрокат оптом в Шымкенте. Цены с НДС для ТОО и ИП, КП и счёт за минуты, доставка по Казахстану.",
    alternates: { canonical: "/catalog" },
  };
}
export const dynamic = "force-dynamic";

export default async function CatalogPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { q } = await searchParams;

  if (q) {
    const result = await listProducts({ q });
    if (result.status === "ok") await logSearch(q, result.products.length);
    return (
      <div className="container py-8">
        <h1 className="mb-6 font-display text-3xl font-semibold">Поиск: «{q}»</h1>
        {result.status === "ok" && result.products.length === 0 ? (
          <div className="card flex flex-col items-start gap-3 p-6">
            <p className="text-lg font-semibold">Ничего не нашлось</p>
            <p className="text-steel-500">Напишите, что нужно: найдём у поставщиков и пришлём цену.</p>
            <div className="flex flex-wrap gap-3">
              <a href={waLink(`Здравствуйте! Ищу: ${q}`)} target="_blank" rel="noopener" className="btn-signal">Спросить в WhatsApp</a>
              <Link href="/spec" className="btn-outline">Загрузить спецификацию</Link>
              <Link href="/catalog" className="btn-outline">Весь каталог</Link>
            </div>
            <div className="w-full max-w-[420px]">
              {/* key: при новом поиске комментарий подставляется заново */}
              <LeadForm key={q} items={[]} title="Или перезвоним сами" hint="Найдём и посчитаем цену." defaultComment={`Ищу: ${q}`.slice(0, 1000)} />
            </div>
          </div>
        ) : (
          <ProductList result={result} />
        )}
      </div>
    );
  }

  return (
    <div className="container py-8">
      <h1 className="mb-6 font-display text-[34px] font-semibold tracking-tight">Каталог</h1>
      <div className="grid grid-cols-[repeat(auto-fill,minmax(280px,1fr))] gap-4">
        {categories.map((c) => (
          <Link key={c.slug} href={`/catalog/${c.slug}`} className="card flex flex-col overflow-hidden hover:border-signal">
            <CategoryPhoto slug={c.slug} />
            <span className="flex items-center gap-4 p-5">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-[10px] bg-signal-50">
              <CategoryIcon name={c.icon} className="h-[26px] w-[26px] text-signal-800" />
            </span>
            <span className="flex flex-col gap-1">
              <span className="text-[17px] font-semibold">{c.name}</span>
              <span className="text-[13px] text-muted-foreground">{c.items}</span>
            </span>
            </span>
          </Link>
        ))}
      </div>
    </div>
  );
}
