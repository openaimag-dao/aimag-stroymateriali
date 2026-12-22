import Link from "next/link";
import type { Metadata } from "next";
import { Calculator, FileText, Phone, Receipt, Truck, Upload } from "lucide-react";
import { getSupabase } from "@/lib/supabase/server";
import { categories, siteConfig, siteUrl } from "@/config/site";
import { waLink } from "@/lib/whatsapp";
import { formatDocDate } from "@/lib/documents";
import { Stars } from "@/components/reviews/stars";

export const metadata: Metadata = {
  title: "О компании и отзывы",
  description: `${siteConfig.name} — оптовые стройматериалы для ТОО и ИП в ${siteConfig.city}е: цены с НДС, КП и счёт онлайн, доставка по Казахстану. Отзывы покупателей.`,
  alternates: { canonical: "/about" },
};
export const dynamic = "force-dynamic";

type Review = { id: string; author_name: string; rating: number; body: string; created_at: string };

const steps = [
  { Icon: Receipt, title: "Цены с НДС открыто", text: "Оптовая цена видна без звонка и регистрации, скидка по объёму применяется в КП автоматически." },
  { Icon: FileText, title: "КП и счёт за минуты", text: "Вход по email и БИН — счёт на оплату и КП в PDF выставляются на реквизиты вашей компании сразу." },
  { Icon: Upload, title: "Разбор спецификаций", text: `Пришлите ведомость в Excel, PDF или фото — сопоставим с каталогом и ответим за ${siteConfig.specResponseMinutes} минут в рабочее время.` },
  { Icon: Calculator, title: "Калькуляторы", text: "Кровля, фундамент, гипсокартон и штукатурка: материалы по размерам объекта сразу в корзину." },
  { Icon: Truck, title: "Доставка", text: `По ${siteConfig.city}у на следующий день, по Казахстану — транспортной компанией за 1–3 дня. Стоимость по городу считается в корзине.` },
];

function plural(n: number, one: string, few: string, many: string) {
  const d = n % 10;
  const dd = n % 100;
  if (d === 1 && dd !== 11) return one;
  if (d >= 2 && d <= 4 && (dd < 12 || dd > 14)) return few;
  return many;
}

async function loadData() {
  const supabase = await getSupabase();
  if (!supabase) return { reviews: [] as Review[], productCount: 0 };
  const [rev, ids] = await Promise.all([supabase.rpc("reviews_public", { p_limit: 100 }), supabase.rpc("catalog_product_ids", {}, { count: "exact", head: true })]);
  return { reviews: (rev.data ?? []) as Review[], productCount: ids.count ?? 0 };
}

export default async function AboutPage() {
  const { reviews, productCount } = await loadData();
  const avg = reviews.length ? reviews.reduce((s, r) => s + r.rating, 0) / reviews.length : 0;

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Store",
    name: siteConfig.name,
    url: siteUrl,
    telephone: siteConfig.phone,
    email: siteConfig.email,
    address: { "@type": "PostalAddress", addressLocality: siteConfig.city, addressCountry: "KZ" },
    ...(reviews.length > 0 && {
      aggregateRating: { "@type": "AggregateRating", ratingValue: avg.toFixed(1), reviewCount: reviews.length, bestRating: 5 },
    }),
  };

  return (
    <div className="container flex flex-col gap-8 py-8">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />

      <section className="flex max-w-[820px] flex-col gap-3">
        <h1 className="font-display text-[34px] font-semibold tracking-tight">О компании</h1>
        <p className="text-[17px] leading-relaxed text-steel-600">
          {siteConfig.name} — оптовые поставки стройматериалов для ТОО и ИП из {siteConfig.city}а. В каталоге{" "}
          {productCount > 0 ? `${productCount} позиций в ${categories.length} разделах` : `${categories.length} разделов`}: металлопрокат,
          кровля, фасад, сухие смеси, утеплитель, трубы, электрика, крепёж, лакокраска, инструмент и спецодежда. Документы выставляет
          ИП AIMAG — плательщик НДС, полные реквизиты указаны в счёте на оплату.
        </p>
      </section>

      <section aria-labelledby="how-h" className="flex flex-col gap-4">
        <h2 id="how-h" className="text-[22px] font-semibold">Как мы работаем</h2>
        <div className="grid grid-cols-[repeat(auto-fill,minmax(250px,1fr))] gap-4">
          {steps.map(({ Icon, title, text }) => (
            <div key={title} className="card flex flex-col gap-2 p-5">
              <Icon className="h-6 w-6 text-signal-800" aria-hidden="true" strokeWidth={1.7} />
              <div className="font-semibold">{title}</div>
              <p className="text-sm text-steel-500">{text}</p>
            </div>
          ))}
        </div>
      </section>

      <section aria-labelledby="rev-h" className="flex flex-col gap-4">
        <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
          <h2 id="rev-h" className="text-[22px] font-semibold">Отзывы покупателей</h2>
          {reviews.length > 0 && (
            <span className="flex items-center gap-2 text-sm text-steel-500">
              <Stars rating={Math.round(avg)} /> {avg.toFixed(1).replace(".", ",")} из 5 · {reviews.length}{" "}
              {plural(reviews.length, "отзыв", "отзыва", "отзывов")}
            </span>
          )}
        </div>
        {reviews.length === 0 ? (
          <p className="card p-6 text-steel-500">
            Отзывов пока нет. Их оставляют покупатели в кабинете после доставки заказа — каждый отзыв привязан к реальному заказу.
          </p>
        ) : (
          <ul className="grid grid-cols-[repeat(auto-fill,minmax(300px,1fr))] gap-4">
            {reviews.map((r) => (
              <li key={r.id} className="card flex flex-col gap-2.5 p-5">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold">{r.author_name}</span>
                  <Stars rating={r.rating} />
                </div>
                <p className="whitespace-pre-line text-[15px]">{r.body}</p>
                <span className="text-xs text-steel-500">{formatDocDate(r.created_at.slice(0, 10))} · заказ доставлен</span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section aria-labelledby="contacts-h" className="card flex flex-col gap-3 p-6">
        <h2 id="contacts-h" className="text-[22px] font-semibold">Контакты</h2>
        <div className="flex flex-wrap gap-x-8 gap-y-2 text-[15px]">
          <a href={siteConfig.phoneHref} className="flex items-center gap-2 font-semibold">
            <Phone className="h-4 w-4" aria-hidden="true" /> {siteConfig.phone}
          </a>
          <a href={waLink()} target="_blank" rel="noopener" className="underline">WhatsApp</a>
          <a href={`mailto:${siteConfig.email}`} className="underline">{siteConfig.email}</a>
          <span className="text-steel-500">{siteConfig.city}, Казахстан</span>
        </div>
        <div className="flex flex-wrap gap-3 pt-1">
          <Link href="/catalog" className="btn-signal">Открыть каталог</Link>
          <Link href="/spec" className="btn-outline">Загрузить спецификацию</Link>
        </div>
      </section>
    </div>
  );
}
