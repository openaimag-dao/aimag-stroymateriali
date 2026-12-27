import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getCategoryPage, PAGE_SIZE } from "@/lib/catalog";
import { parseFilters } from "@/lib/catalog-types";
import { ProductList } from "@/components/catalog/product-list";
import { GroupCard } from "@/components/catalog/group-card";
import { CatalogFilters } from "@/components/catalog/catalog-filters";
import { Pagination } from "@/components/catalog/pagination";
import { parsePage } from "@/lib/paging";
import { breadcrumbJsonLd, categoryDescription, jsonLdHtml, openGraphFor } from "@/lib/seo";

export const dynamic = "force-dynamic";

const calcBanners: Record<string, { href: string; title: string; text: string }> = {
  roofing: { href: "/calc/roof", title: "Калькулятор кровли", text: "покрытие, конёк, мембрана, саморезы и водосток по размерам дома" },
  metal: { href: "/calc/foundation", title: "Калькулятор фундамента", text: "бетон, цемент и арматура для ленты или плиты" },
  "dry-mixes": { href: "/calc/walls", title: "Калькулятор гипсокартона и штукатурки", text: "листы, профиль, крепёж, штукатурка и грунтовка по размерам стен" },
};

type Props = {
  params: Promise<{ slug: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export async function generateMetadata({ params, searchParams }: Props): Promise<Metadata> {
  const { slug } = await params;
  const pageNo = parsePage((await searchParams).page);
  const page = await getCategoryPage(slug, {});
  if (!page) return { title: "Каталог" };
  const name = page.category.name;
  const title = `${name} оптом в Шымкенте${pageNo > 1 ? ` — страница ${pageNo}` : ""}`;
  const examples = [...page.groups.map((g) => g.name), ...page.loose.map((p) => p.name)];
  const description = categoryDescription(name, page.children.map((c) => c.name), examples);
  const path = `/catalog/${page.category.slug}${pageNo > 1 ? `?page=${pageNo}` : ""}`;
  return { title, description, alternates: { canonical: path }, openGraph: openGraphFor(title, description, path) };
}

export default async function CategoryPage({ params, searchParams }: Props) {
  const { slug } = await params;
  const sp = await searchParams;
  const filters = parseFilters(sp);
  const page = await getCategoryPage(slug, filters, parsePage(sp.page));
  if (!page) notFound();

  const { category, parent, children, siblings, attrs, groups, loose, looseTotal, pageNo, signedIn } = page;
  const action = `/catalog/${category.slug}`;
  const hasFilters = Object.keys(filters).length > 0;

  return (
    <div className="container py-7">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={jsonLdHtml(
          breadcrumbJsonLd([
            { name: "Главная", path: "" },
            { name: "Каталог", path: "/catalog" },
            ...(parent ? [{ name: parent.name, path: `/catalog/${parent.slug}` }] : []),
            { name: category.name, path: action },
          ]),
        )}
      />
      <nav aria-label="Хлебные крошки" className="mb-3 text-sm text-muted-foreground">
        <Link href="/">Главная</Link> / <Link href="/catalog">Каталог</Link>
        {parent && (
          <>
            {" "}/ <Link href={`/catalog/${parent.slug}`}>{parent.name}</Link>
          </>
        )}{" "}
        / {category.name}
      </nav>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-[34px] font-semibold tracking-tight">{category.name}</h1>
        {page.status === "ok" && (
          <a href={`/api/price-list/${category.slug}`} rel="nofollow" className="btn-outline">
            Скачать прайс (Excel)
          </a>
        )}
      </div>
      {calcBanners[(parent ?? category).slug] && (
        <Link
          href={calcBanners[(parent ?? category).slug].href}
          className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-signal/40 bg-signal/10 px-5 py-4 hover:border-signal"
        >
          <span>
            <b className="font-semibold">{calcBanners[(parent ?? category).slug].title}</b>
            <span className="text-steel-500"> — {calcBanners[(parent ?? category).slug].text}</span>
          </span>
          <span className="font-semibold text-signal-800">Рассчитать →</span>
        </Link>
      )}

      {(children.length > 0 || parent) && (
        <nav aria-label={`Разделы: ${(parent ?? category).name}`} className="-mx-4 mb-6 flex gap-2 overflow-x-auto px-4 pb-1 md:mx-0 md:flex-wrap md:overflow-visible md:p-0">
          <SubLink href={`/catalog/${(parent ?? category).slug}`} active={!parent}>Все</SubLink>
          {(parent ? siblings : children).map((c) => (
            <SubLink key={c.slug} href={`/catalog/${c.slug}`} active={c.slug === category.slug}>
              {c.name}
            </SubLink>
          ))}
        </nav>
      )}

      {page.status === "not_configured" && (
        <Notice title="База ещё не подключена">Подразделы, фильтры и товары появятся после подключения Supabase.</Notice>
      )}
      {page.status === "error" && <Notice title="Не удалось загрузить раздел">Обновите страницу или напишите нам в WhatsApp — пришлём цены.</Notice>}

      {page.status === "ok" && (
        <div className="flex flex-wrap items-start gap-6">
          {attrs.some((a) => a.isFilter) && (
            <aside className="max-w-full flex-[1_1_260px]">
              <CatalogFilters action={action} attrs={attrs} filters={filters} />
            </aside>
          )}
          <section aria-label="Товары" className="flex min-w-0 flex-[999_1_640px] flex-col gap-4">
            {!signedIn && (
              <p className="rounded-lg bg-signal-50 p-4 text-[15px]">
                Цены с НДС для всех. Чтобы получить КП и счёт на свою компанию — войдите по БИН.{" "}
                <Link href={`/login?next=${encodeURIComponent(action)}`} className="font-semibold underline">Войти по БИН</Link>
              </p>
            )}
            {looseTotal > PAGE_SIZE && (
              <p className="text-sm text-muted-foreground">
                Товаров в разделе: {looseTotal.toLocaleString("ru-RU")}. Нужный быстрее найти через поиск вверху страницы.
              </p>
            )}
            {pageNo > 1 && loose.length === 0 ? (
              <Notice title="Такой страницы нет">
                <Link href={action} className="font-semibold underline">Вернуться к началу раздела</Link>
              </Notice>
            ) : groups.length === 0 && loose.length === 0 ? (
              <Notice title={hasFilters ? "Ничего не найдено" : "Раздел наполняется"}>
                {hasFilters ? (
                  <>Попробуйте убрать часть фильтров или <Link href="/spec" className="font-semibold underline">пришлите спецификацию</Link> — найдём под заказ.</>
                ) : (
                  <>Позиции добавляются из прайсов поставщиков. Нужна позиция сейчас? <Link href="/spec" className="font-semibold underline">Загрузите спецификацию</Link></>
                )}
              </Notice>
            ) : (
              <>
                {/* группы с вариантами — только на первой странице */}
                <div className={`grid grid-cols-[repeat(auto-fill,minmax(min(100%,420px),1fr))] gap-4 ${pageNo > 1 ? "hidden" : ""}`}>
                  {groups.map((g) => (
                    <GroupCard key={g.id} group={g} attrs={attrs} signedIn={signedIn} />
                  ))}
                </div>
                {loose.length > 0 && <ProductList result={{ status: "ok", products: loose }} />}
                <Pagination base={action} page={pageNo} pages={Math.ceil(looseTotal / PAGE_SIZE)} />
              </>
            )}
          </section>
        </div>
      )}
    </div>
  );
}

function SubLink({ href, active, children }: { href: string; active: boolean; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={`inline-flex min-h-11 shrink-0 items-center whitespace-nowrap rounded-full px-4 text-[15px] font-medium ${
        active ? "bg-steel-900 text-white" : "border border-input bg-white hover:border-steel-400"
      }`}
    >
      {children}
    </Link>
  );
}

function Notice({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="card flex flex-col gap-2 p-6">
      <h2 className="text-lg font-semibold">{title}</h2>
      <p className="text-[15px] text-steel-500">{children}</p>
    </div>
  );
}
