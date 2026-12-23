import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getPriceHistory, getProductPage, PRICE_HISTORY_DAYS } from "@/lib/product";
import { PriceHistory } from "@/components/catalog/price-history";
import { formatTenge, isOnRequest, ON_REQUEST } from "@/lib/money";
import { AskPrice } from "@/components/catalog/ask-price";
import { LeadForm } from "@/components/leads/lead-form";
import { siteConfig, siteUrl } from "@/config/site";
import { AddToCart } from "@/components/cart/add-to-cart";
import { getProductImages } from "@/lib/product-images";
import { isSamplePhoto, productImageUrl } from "@/lib/product-art";
import { ProductImage } from "@/components/catalog/product-image";
import { waLink } from "@/lib/whatsapp";
import { getRelated } from "@/lib/related";
import { breadcrumbJsonLd, clip, jsonLdHtml, openGraphFor } from "@/lib/seo";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const p = await getProductPage((await params).id);
  if (!p) return { title: "Товар не найден", robots: { index: false } };
  const onRequest = isOnRequest(p.priceKzt);
  const title = onRequest ? `${p.name} — купить оптом, цена по запросу` : `${p.name} — цена ${formatTenge(p.priceKzt)} за ${p.unit}`;
  const price = onRequest ? "Цену сообщим по запросу" : `Цена с НДС ${formatTenge(p.priceKzt)} за ${p.unit}`;
  const description = `${clip(`${p.name}${p.spec ? `, ${p.spec}` : ""}`, 90)}. ${price} в ${siteConfig.city}е, КП и счёт для ТОО и ИП, доставка по Казахстану.`;
  return { title, description, alternates: { canonical: `/product/${p.id}` }, openGraph: openGraphFor(title, description, `/product/${p.id}`) };
}

export default async function ProductPage({ params }: Props) {
  const { id } = await params;
  const [p, history] = await Promise.all([getProductPage(id), getPriceHistory(id)]);
  if (!p) notFound();
  const imagePath = (await getProductImages([p.id])).get(p.id) ?? null;
  const imageUrl = isSamplePhoto(imagePath) ? null : productImageUrl(imagePath); // в поисковики — только настоящие фото
  const related = await getRelated(p.categorySlug, p.id);
  const onRequest = isOnRequest(p.priceKzt);

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: p.name,
    description: p.spec ?? p.name,
    category: p.categoryName,
    ...(imageUrl && { image: imageUrl }),
    ...(!onRequest && {
      offers: {
        "@type": "Offer",
        url: `${siteUrl}/product/${p.id}`,
        priceCurrency: "KZT",
        price: p.priceKzt,
        availability: p.inStock ? "https://schema.org/InStock" : "https://schema.org/PreOrder",
        seller: { "@type": "Organization", name: siteConfig.name },
      },
    }),
  };

  return (
    <div className="container flex flex-col gap-6 py-8">
      <script type="application/ld+json" dangerouslySetInnerHTML={jsonLdHtml(jsonLd)} />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={jsonLdHtml(
          breadcrumbJsonLd([
            { name: "Главная", path: "" },
            { name: "Каталог", path: "/catalog" },
            ...(p.parentSlug ? [{ name: p.parentName ?? "", path: `/catalog/${p.parentSlug}` }] : []),
            { name: p.categoryName, path: `/catalog/${p.categorySlug}` },
            { name: p.name, path: `/product/${p.id}` },
          ]),
        )}
      />
      <nav aria-label="Хлебные крошки" className="text-sm text-muted-foreground">
        <Link href="/">Главная</Link> / <Link href="/catalog">Каталог</Link> /{" "}
        {p.parentSlug && (
          <>
            <Link href={`/catalog/${p.parentSlug}`}>{p.parentName}</Link> /{" "}
          </>
        )}
        <Link href={`/catalog/${p.categorySlug}`}>{p.categoryName}</Link>
      </nav>

      <div className="flex flex-wrap items-start gap-6">
        <section className="flex min-w-0 flex-[999_1_520px] flex-col gap-4">
          {p.groupName && <span className="text-[13px] text-muted-foreground">{p.groupName}</span>}
          <h1 className="font-display text-[30px] font-semibold leading-tight tracking-tight">{p.name}</h1>
          {p.spec && <p className="text-[17px] text-steel-500">{p.spec}</p>}
          <ProductImage name={p.name} path={imagePath} className="aspect-[4/3] w-full max-w-[420px] rounded-xl border" />
          {p.attrs.length > 0 && (
            <dl className="card grid grid-cols-[minmax(120px,auto)_1fr] gap-x-6 gap-y-2 p-5 text-[15px]">
              {p.attrs.map((a) => (
                <div key={a.name} className="contents">
                  <dt className="text-muted-foreground">{a.name}</dt>
                  <dd className="font-medium">{a.value}</dd>
                </div>
              ))}
              <dt className="text-muted-foreground">Единица</dt>
              <dd className="font-medium">{p.unit}</dd>
            </dl>
          )}
        </section>

        <aside className="card flex min-w-0 flex-[1_1_320px] flex-col gap-4 p-6">
          <div className="flex flex-col gap-1">
            {onRequest ? (
              <>
                <span className="text-2xl font-bold">{ON_REQUEST}</span>
                <span className="text-[13px] text-muted-foreground">Напишите нужное количество — пришлём цену с НДС за {p.unit}.</span>
              </>
            ) : (
              <>
                <span className="text-3xl font-bold tabular-nums">
                  {formatTenge(p.priceKzt)}
                  <span className="text-base font-medium text-muted-foreground">/{p.unit}</span>
                </span>
                <span className="text-[13px] text-muted-foreground">с НДС {siteConfig.vatPct}%</span>
              </>
            )}
          </div>
          {p.tiers.length > 0 && (
            <ul className="flex flex-col gap-1 rounded-lg bg-steel-50 p-3 text-sm tabular-nums">
              {p.tiers.map((t) => (
                <li key={t.minQty}>
                  от {t.minQty} {p.unit} — <b>{formatTenge(t.priceKzt)}</b>
                </li>
              ))}
            </ul>
          )}
          {p.inStock ? (
            <span className="badge self-start bg-emerald-50 text-emerald-800">На складе</span>
          ) : (
            <span className="badge self-start bg-amber-50 text-amber-900">Под заказ{p.leadTimeDays ? ` · ${p.leadTimeDays} дн.` : ""}</span>
          )}
          {onRequest ? (
            <>
              <AskPrice productId={p.id} name={p.name} />
              <LeadForm items={[{ productId: p.id }]} title="Или перезвоним сами" hint="Напишите количество в комментарии — посчитаем цену." />
            </>
          ) : (
            <>
              <AddToCart productId={p.id} name={p.name} unit={p.unit} priceKzt={p.priceKzt} />
              <a
                href={waLink(`Здравствуйте! Интересует: ${p.name} (${formatTenge(p.priceKzt)}/${p.unit}). ${siteUrl}/product/${p.id}`)}
                target="_blank"
                rel="noopener"
                className="btn-outline"
              >
                Спросить в WhatsApp
              </a>
            </>
          )}
          <p className="text-[13px] leading-relaxed text-muted-foreground">
            КП и счёт на вашу компанию — после входа по БИН. Персональная скидка и оптовая цена применяются в КП автоматически.
          </p>
        </aside>
      </div>

      {!onRequest && <PriceHistory points={history} current={p.priceKzt} unit={p.unit} days={PRICE_HISTORY_DAYS} />}

      {related.length > 0 && (
        <section aria-labelledby="related-h" className="flex flex-col gap-3">
          <h2 id="related-h" className="text-[19px] font-semibold">Ещё в разделе</h2>
          <ul className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            {related.map((r) => (
              <li key={r.id}>
                <Link href={`/product/${r.id}`} className="card flex h-full flex-col gap-2 p-3 hover:border-signal">
                  <ProductImage name={r.name} path={r.imagePath} className="aspect-[4/3] w-full rounded-lg" />
                  <span className="text-[14px] font-semibold leading-snug">{r.name}</span>
                  <span className="mt-auto font-bold tabular-nums">
                    {isOnRequest(r.priceKzt) ? (
                      <span className="text-[13px] font-semibold">{ON_REQUEST}</span>
                    ) : (
                      <>
                        {formatTenge(r.priceKzt)}
                        <span className="text-[13px] font-medium text-muted-foreground">/{r.unit}</span>
                      </>
                    )}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
