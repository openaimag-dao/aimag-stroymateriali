"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { FileText, Trash2 } from "lucide-react";
import { useCart } from "./cart-provider";
import { QtyInput } from "./qty-input";
import { StickyBar } from "@/components/layout/sticky-bar";
import { LeadForm } from "@/components/leads/lead-form";
import { nextTier, totals, unitPriceForQty } from "@/lib/pricing";
import { formatTenge } from "@/lib/money";
import { siteConfig } from "@/config/site";
import { cartPrices, checkout, estimateDelivery, type CartPrice } from "@/app/cart/actions";
import { cityDeliveryNote, formatWeight, type DeliveryEstimate } from "@/lib/delivery";
import { cartMessage, waLink } from "@/lib/whatsapp";

export type CheckoutStatus = "guest" | "no_company" | "ready";

const deliveries = [
  { id: "pickup", name: "Самовывоз", note: `${siteConfig.city}, бесплатно` },
  { id: "city", name: `По ${siteConfig.city}у`, note: "на следующий день" },
  { id: "intercity", name: "По Казахстану", note: "транспортной компанией, 1–3 дня" },
] as const;

export function CartView({ status }: { status: CheckoutStatus }) {
  const { items, setQty, remove, clear } = useCart();
  const router = useRouter();
  const totalRef = useRef<HTMLElement>(null);
  const [delivery, setDelivery] = useState<(typeof deliveries)[number]["id"]>("pickup");
  const [city, setCity] = useState("");
  const [address, setAddress] = useState("");
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();
  const [estimate, setEstimate] = useState<DeliveryEstimate | null>(null);

  // цены в корзине запомнены при добавлении — сверяем с каталогом и применяем оптовые
  const [prices, setPrices] = useState<Record<string, CartPrice> | null>(null);
  const idsKey = items.map((i) => i.productId).join(",");
  useEffect(() => {
    if (!idsKey) return;
    let cancelled = false;
    cartPrices(idsKey.split(","))
      .then((res) => !cancelled && setPrices(res))
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [idsKey]);

  // вес и стоимость доставки пересчитываются при изменении корзины (с небольшой задержкой при вводе количества)
  const cartKey = items.map((i) => `${i.productId}:${i.qty}`).join(",");
  useEffect(() => {
    if (!cartKey) return setEstimate(null);
    let cancelled = false;
    const timer = setTimeout(async () => {
      const lines = cartKey.split(",").map((x) => {
        const [productId, qty] = x.split(":");
        return { productId, qty: Number(qty) };
      });
      const res = await estimateDelivery(lines).catch(() => null);
      if (!cancelled) setEstimate(res);
    }, 400);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [cartKey]);
  const cityCost = delivery === "city" && estimate?.unknownLines === 0 ? estimate.costKzt : null;

  function submit(withInvoice: boolean) {
    setError("");
    startTransition(async () => {
      const res = await checkout({
        items: items.map((i) => ({ productId: i.productId, qty: i.qty })),
        delivery,
        city: delivery === "intercity" ? city : delivery === "city" ? siteConfig.city : undefined,
        address: delivery === "pickup" ? undefined : address,
        withInvoice,
      });
      if (res.error || !res.quoteId) {
        setError(res.error ?? "Не удалось сформировать документ.");
        return;
      }
      clear();
      const q = res.invoiceErrorCode ? `?invoice_error=${res.invoiceErrorCode}` : "";
      router.push(`/account/quotes/${res.quoteId}${q}`);
    });
  }

  if (items.length === 0) {
    return (
      <div className="card flex flex-col items-start gap-3 p-8">
        <p className="text-lg font-semibold">Корзина пуста</p>
        <p className="text-steel-500">Добавьте товары из каталога или загрузите спецификацию — посчитаем сами.</p>
        <div className="flex flex-wrap gap-3">
          <Link href="/catalog" className="btn-signal">В каталог</Link>
          <Link href="/spec" className="btn-outline">Загрузить спецификацию</Link>
        </div>
      </div>
    );
  }

  const lines = items.map((i) => {
    const p = prices?.[i.productId];
    return {
      ...i,
      gone: Boolean(prices) && !p,
      priceKzt: p ? unitPriceForQty(p.priceKzt, p.tiers, i.qty) : i.priceKzt,
      discounted: p ? unitPriceForQty(p.priceKzt, p.tiers, i.qty) < p.priceKzt : false,
      next: p ? nextTier(p.priceKzt, p.tiers, i.qty) : null,
    };
  });
  const available = lines.filter((i) => !i.gone);
  const hasGone = available.length < lines.length;
  const t = totals(available.map((i) => ({ qty: i.qty, unitPriceKzt: i.priceKzt })));

  return (
    <div className="flex flex-wrap items-start gap-6">
      <div className="flex min-w-0 flex-[999_1_600px] flex-col gap-5">
        <section aria-label="Товары" className="card py-2 md:overflow-x-auto">
          <table className="block w-full border-collapse text-[15px] md:table md:min-w-[640px]">
            <thead className="hidden md:table-header-group">
              <tr className="text-left text-[13px] text-muted-foreground">
                <th scope="col" className="px-5 py-3 font-medium">Товар</th>
                <th scope="col" className="px-3 py-3 font-medium">Кол-во</th>
                <th scope="col" className="px-3 py-3 text-right font-medium">Цена с НДС</th>
                <th scope="col" className="px-3 py-3 text-right font-medium">Сумма</th>
                <th scope="col" className="px-5 py-3"><span className="sr-only">Удалить</span></th>
              </tr>
            </thead>
            <tbody className="block md:table-row-group">
              {lines.map((i) => (
                <tr key={i.productId} className="grid grid-cols-[1fr_auto] items-center gap-x-3 gap-y-2 border-t border-steel-100 px-4 py-3 first:border-t-0 md:table-row md:p-0 md:first:border-t">
                  <td className="font-semibold md:px-5 md:py-4">
                    {i.name}
                    <span className="block text-[13px] font-normal text-muted-foreground md:hidden">{formatTenge(i.priceKzt)} за {i.unit}</span>
                    {i.gone && <span className="block text-[13px] font-normal text-red-700">Снят с продажи — удалите из корзины</span>}
                    {i.discounted && <span className="block text-[13px] font-normal text-emerald-800">Применена оптовая цена</span>}
                    {i.next && (
                      <span className="block text-[13px] font-normal text-muted-foreground">
                        от {i.next.minQty} {i.unit} — {formatTenge(i.next.priceKzt)}
                      </span>
                    )}
                  </td>
                  <td className="col-start-1 row-start-2 md:px-3 md:py-4">
                    <label className="flex items-center gap-2">
                      <QtyInput value={i.qty} onChange={(n) => setQty(i.productId, n)} label={`Количество, ${i.unit}`} />
                      <span className="text-muted-foreground">{i.unit}</span>
                    </label>
                  </td>
                  <td className="hidden px-3 py-4 text-right tabular-nums md:table-cell">{formatTenge(i.priceKzt)}</td>
                  <td className="col-start-2 row-start-2 whitespace-nowrap text-right font-semibold tabular-nums md:px-3 md:py-4">{formatTenge(Math.round(i.qty * i.priceKzt))}</td>
                  <td className="col-start-2 row-start-1 self-start text-right md:px-5 md:py-4">
                    <button type="button" onClick={() => remove(i.productId)} aria-label={`Удалить ${i.name}`} className="inline-flex h-11 w-11 items-center justify-center rounded-lg hover:bg-steel-50">
                      <Trash2 className="h-[18px] w-[18px]" aria-hidden="true" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        <section aria-labelledby="del-h" className="card flex flex-col gap-3.5 p-6">
          <h2 id="del-h" className="text-[19px] font-semibold">Доставка</h2>
          <div role="radiogroup" aria-labelledby="del-h" className="grid grid-cols-[repeat(auto-fit,minmax(200px,1fr))] gap-3">
            {deliveries.map((d) => (
              <button
                key={d.id}
                type="button"
                role="radio"
                aria-checked={delivery === d.id}
                onClick={() => setDelivery(d.id)}
                className={`flex min-h-[72px] flex-col gap-1 rounded-[10px] px-4 py-3.5 text-left ${delivery === d.id ? "border-2 border-signal bg-signal-50" : "border border-input bg-white"}`}
              >
                <span className="font-semibold">{d.name}</span>
                <span className="text-[13px] text-muted-foreground">{d.note}</span>
              </button>
            ))}
          </div>
          {delivery !== "pickup" && (
            <div className="flex flex-wrap gap-3">
              {delivery === "intercity" && (
                <label className="flex flex-[1_1_200px] flex-col gap-1.5 text-[13px] text-muted-foreground">
                  Город доставки
                  <input value={city} onChange={(e) => setCity(e.target.value)} maxLength={120} className="field" placeholder="Туркестан" />
                </label>
              )}
              <label className="flex flex-[2_1_320px] flex-col gap-1.5 text-[13px] text-muted-foreground">
                Адрес объекта
                <input value={address} onChange={(e) => setAddress(e.target.value)} maxLength={300} className="field" placeholder="Улица, дом, ориентир" />
              </label>
              <p className="w-full text-sm text-steel-500">
                {delivery === "city" && estimate
                  ? cityDeliveryNote(estimate)
                  : `Стоимость доставки менеджер рассчитает по весу${estimate?.unknownLines === 0 ? ` (${formatWeight(estimate.weightKg)})` : ""} и адресу и добавит в КП.`}
              </p>
            </div>
          )}
        </section>
      </div>

      <aside ref={totalRef} id="total" aria-labelledby="sum-h" className="card scroll-mt-24 flex min-w-0 flex-[1_1_340px] flex-col gap-4 p-6">
        <h2 id="sum-h" className="text-[19px] font-semibold">Итого</h2>
        <dl className="flex flex-col gap-2.5 text-[15px] tabular-nums">
          <Row label="Товары без НДС" value={formatTenge(t.netKzt)} />
          <Row label={`НДС ${siteConfig.vatPct}%`} value={formatTenge(t.vatKzt)} />
          <Row label="Доставка" value={delivery === "pickup" ? formatTenge(0) : cityCost !== null ? formatTenge(cityCost) : "отдельно"} />
          {estimate && estimate.unknownLines === 0 && <Row label="Вес заказа" value={formatWeight(estimate.weightKg)} />}
          <div className="flex justify-between gap-3 border-t pt-3 text-xl font-bold">
            <dt>К оплате с НДС</dt>
            <dd>{formatTenge(t.totalKzt + (cityCost ?? 0))}</dd>
          </div>
        </dl>
        {status === "ready" && (
          <>
            <button type="button" disabled={pending || hasGone} onClick={() => submit(true)} className="btn-signal h-[52px] text-base">
              {pending ? "Формируем документы…" : "Выставить счёт на оплату"}
            </button>
            <button type="button" disabled={pending || hasGone} onClick={() => submit(false)} className="btn-outline h-[52px] text-base">
              <FileText className="h-[18px] w-[18px]" aria-hidden="true" /> Получить КП в PDF
            </button>
          </>
        )}
        {status === "guest" && (
          <>
            <Link href="/login?next=/cart" className="btn-signal h-[52px] text-base">Войти и выставить счёт</Link>
            <p className="text-[13px] text-muted-foreground">Счёт и КП оформляются на реквизиты вашей компании — нужен вход по email и БИН.</p>
          </>
        )}
        {status === "no_company" && (
          <Link href="/account" className="btn-signal h-[52px] text-base">Указать данные компании</Link>
        )}
        <a
          href={waLink(cartMessage(available, deliveries.find((d) => d.id === delivery)?.name))}
          target="_blank"
          rel="noopener"
          className="btn-outline h-12 text-[15px]"
        >
          Отправить заказ в WhatsApp
        </a>
        {status !== "ready" && available.length > 0 && <LeadForm items={available.slice(0, 100).map((i) => ({ productId: i.productId, qty: i.qty }))} />}
        {error && (
          <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-800">{error}</p>
        )}
        <p className="text-[13px] leading-relaxed text-muted-foreground">
          КП действует {siteConfig.quoteValidDays} дней. Оптовая цена по объёму уже учтена, персональная скидка — в КП. Товар под заказ — по 100%
          предоплате. Вопросы: <a href={siteConfig.phoneHref} className="font-semibold text-foreground">{siteConfig.phone}</a>
        </p>
      </aside>
      <StickyBar watch={totalRef}>
        <span className="flex flex-col">
          <span className="text-[13px] text-muted-foreground">Итого с НДС</span>
          <span className="font-bold tabular-nums">{formatTenge(t.totalKzt + (cityCost ?? 0))}</span>
        </span>
        <a href="#total" className="btn-signal whitespace-nowrap">Оформить</a>
      </StickyBar>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-3">
      <dt className="text-steel-500">{label}</dt>
      <dd>{value}</dd>
    </div>
  );
}
