import Link from "next/link";
import type { Metadata } from "next";
import { getCatalogMenu } from "@/lib/catalog-menu";
import { listProducts } from "@/lib/catalog";
import { ProductList } from "@/components/catalog/product-list";
import { SearchResults } from "@/components/catalog/search-results";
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
          result.status === "ok" ? <SearchResults key={q} products={result.products} /> : <ProductList result={result} />
        )}
      </div>
    );
  }

  const menu = await getCatalogMenu();

  return (
    <div className="container py-8">
      <h1 className="mb-6 font-display text-[34px] font-semibold tracking-tight">Каталог</h1>
      <div className="grid grid-cols-[repeat(auto-fill,minmax(280px,1fr))] items-start gap-4">
        {menu.map((c) => (
          <div key={c.slug} className="card flex flex-col overflow-hidden">
            <Link href={`/catalog/${c.slug}`} className="group flex flex-col">
              <CategoryPhoto slug={c.slug} />
              <span className="flex items-center gap-4 px-5 pb-2 pt-5">
                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-[10px] bg-signal-50">
                  <CategoryIcon name={c.icon} className="h-[26px] w-[26px] text-signal-800" />
                </span>
                <span className="text-[17px] font-semibold underline-offset-4 group-hover:underline">{c.name}</span>
              </span>
            </Link>
            {c.links.length > 0 ? (
              <ul className="flex flex-wrap gap-2 px-5 pb-5 pt-2">
                {c.links.map((l) => (
                  <li key={l.href}>
                    <Link href={l.href} className="inline-flex min-h-10 items-center rounded-lg bg-steel-50 px-3 py-1.5 text-sm hover:bg-signal-50">
                      {l.name}
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="px-5 pb-5 pt-2 text-sm text-muted-foreground">{c.items}</p>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
