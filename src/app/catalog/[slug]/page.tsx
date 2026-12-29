import Image from "next/image";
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
import { CategoryIcon } from "@/components/catalog/category-icon";
import { categories } from "@/config/site";
import { productImageUrl } from "@/lib/product-art";
import { typePhotoPath } from "@/lib/type-photo";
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
  const subsections = parent ? siblings : children;
  const tiles = children.length > 0;
  const hasFilterAttrs = attrs.some((a) => a.isFilter && a.options.length > 0);
  const calc = calcBanners[(parent ?? category).slug];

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
      <div className="mb-4 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h1 className="font-display text-[28px] font-semibold leading-tight tracking-tight md:text-[34px]">{category.name}</h1>
        {page.status === "ok" && (
          <span className="flex flex-wrap gap-x-4 text-sm font-semibold">
            {calc && (
              <Link href={calc.href} title={calc.text} className="text-signal-800 underline underline-offset-4">
                {calc.title} →
              </Link>
            )}
            <a href={`/api/price-list/${category.slug}`} rel="nofollow" className="underline underline-offset-4">
              Скачать прайс (Excel)
            </a>
          </span>
        )}
      </div>

      {/* телефон и планшет: подразделы лентой; на широком экране они в колонке слева */}
      {subsections.length > 0 && !(tiles && !parent) && (
        <nav aria-label={`Разделы: ${(parent ?? category).name}`} className="-mx-4 mb-4 flex gap-2 overflow-x-auto px-4 pb-1 md:mx-0 md:flex-wrap md:overflow-visible md:p-0 lg:hidden">
          <SubLink href={`/catalog/${(parent ?? category).slug}`} active={!parent}>Все</SubLink>
          {subsections.map((c) => (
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
        <div className="flex flex-col items-start gap-5 lg:flex-row">
          {(subsections.length > 0 || hasFilterAttrs) && (
            <aside className={`w-full shrink-0 flex-col gap-4 lg:flex lg:w-[248px] ${hasFilterAttrs ? "flex" : "hidden"}`}>
              {subsections.length > 0 && (
                <nav aria-label={`Подразделы: ${(parent ?? category).name}`} className="card hidden flex-col p-2 text-[15px] lg:flex">
                  <SideLink href={`/catalog/${(parent ?? category).slug}`} active={!parent}>Все: {(parent ?? category).name}</SideLink>
                  {subsections.map((c) => (
                    <SideLink key={c.slug} href={`/catalog/${c.slug}`} active={c.slug === category.slug}>
                      {c.name}
                    </SideLink>
                  ))}
                </nav>
              )}
              {hasFilterAttrs && <CatalogFilters action={action} attrs={attrs} filters={filters} />}
            </aside>
          )}
          <section aria-label="Товары" className="flex w-full min-w-0 flex-1 flex-col gap-4">
            {/* верхний раздел: сначала выбрать отдел */}
            {tiles && !parent && pageNo === 1 && !hasFilters && (
              <ul aria-label="Выберите отдел" className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 xl:grid-cols-4">
                {children.map((c) => (
                  <li key={c.slug}>
                    <Link href={`/catalog/${c.slug}`} className="card flex h-full flex-col gap-2 p-2.5 hover:border-signal">
                      <SectionThumb slug={c.slug} parent={category.slug} />
                      <span className="text-[14px] font-semibold leading-snug">{c.name}</span>
                    </Link>
                  </li>
                ))}
              </ul>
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
                <div className={`grid grid-cols-[repeat(auto-fill,minmax(min(100%,300px),1fr))] items-start gap-3 ${pageNo > 1 ? "hidden" : ""}`}>
                  {groups.map((g) => (
                    <GroupCard key={g.id} group={g} attrs={attrs} signedIn={signedIn} />
                  ))}
                </div>
                {loose.length > 0 && <ProductList result={{ status: "ok", products: loose }} />}
                <Pagination base={action} page={pageNo} pages={Math.ceil(looseTotal / PAGE_SIZE)} />
              </>
            )}
            {!signedIn && (
              <p className="rounded-lg bg-signal-50 p-4 text-[15px]">
                Цены с НДС для всех. Чтобы получить КП и счёт на свою компанию — войдите по БИН.{" "}
                <Link href={`/login?next=${encodeURIComponent(action)}`} className="font-semibold underline">Войти по БИН</Link>
              </p>
            )}
          </section>
        </div>
      )}
    </div>
  );
}

/** Фото для плиток отделов там, где по типу товара его не подобрать. */
const tilePhotos: Record<string, string> = {
  "roof-fasteners": "screw",
  "el-other": "extension",
  "power-tools": "grinder",
  "hand-tools": "hammer",
  "construction-equipment": "scaffold",
  "tool-consumables": "drill-bit",
  "screws": "screw",
  "anchors": "anchor",
  "paints-primers": "paint",
  "foam-sealants": "foam",
  "gloves": "gloves",
  "pe-pipes": "pe-pipe",
};

/** Картинка отдела: фото по типу товара, а если своего нет — значок раздела (не повторяем одно фото). */
function SectionThumb({ slug, parent }: { slug: string; parent: string }) {
  const path = tilePhotos[slug] ? `type:${tilePhotos[slug]}` : typePhotoPath("", slug, parent);
  const url = path?.startsWith("type:") ? productImageUrl(path) : null;
  return (
    <span className="relative flex aspect-[2/1] w-full items-center justify-center overflow-hidden rounded-lg bg-steel-50">
      {url ? (
        <Image src={url} alt="" fill sizes="(max-width: 640px) 45vw, 240px" className="object-cover" />
      ) : (
        <CategoryIcon name={categories.find((c) => c.slug === parent)?.icon ?? "Layers"} className="h-8 w-8 text-steel-400" />
      )}
    </span>
  );
}

function SideLink({ href, active, children }: { href: string; active: boolean; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={`flex min-h-10 items-center rounded-lg px-3 py-1.5 leading-snug ${active ? "bg-steel-900 font-semibold text-white" : "hover:bg-steel-50"}`}
    >
      {children}
    </Link>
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
