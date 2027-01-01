import Link from "next/link";
import type { CatalogResult } from "@/lib/catalog";
import { formatTenge, isOnRequest, ON_REQUEST } from "@/lib/money";
import { AskPrice } from "@/components/catalog/ask-price";
import { ProductImage } from "@/components/catalog/product-image";
import { AddToCart } from "@/components/cart/add-to-cart";

export function ProductList({ result }: { result: CatalogResult }) {
  if (result.status === "not_configured") {
    return <Notice title="База ещё не подключена">Добавьте ключи Supabase в переменные окружения — товары появятся здесь.</Notice>;
  }
  if (result.status === "login_required") {
    return (
      <Notice title="Оптовые цены — после входа">
        Цены и наличие видны зарегистрированным компаниям.{" "}
        <Link href="/login" className="font-semibold underline">Войти по БИН</Link>
      </Notice>
    );
  }
  if (result.status === "error") {
    return <Notice title="Не удалось загрузить каталог">Обновите страницу или напишите нам в WhatsApp — пришлём цены.</Notice>;
  }
  if (result.products.length === 0) {
    return (
      <Notice title="Здесь пока пусто">
        Позиции добавляются из прайсов поставщиков. Нужна позиция сейчас?{" "}
        <Link href="/spec" className="font-semibold underline">Загрузите спецификацию</Link>
      </Notice>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      {result.products.some((p) => p.price_kzt !== null && !isOnRequest(p.price_kzt)) && (
        <p className="text-sm text-muted-foreground">Цены с НДС 16%. Оптовая цена применяется автоматически от указанного объёма.</p>
      )}
      {result.products.map((p) => {
        const tier = [...p.price_tiers].sort((a, b) => a.min_qty - b.min_qty)[0];
        return (
          <article key={p.id} className="card flex flex-wrap items-center gap-x-3 gap-y-3 p-4 md:gap-x-6 md:px-5">
            <Link href={`/product/${p.id}`} tabIndex={-1} aria-hidden="true" className="shrink-0">
              <ProductImage name={p.name} path={p.image_path} className="h-[72px] w-24 rounded-lg" sizes="96px" />
            </Link>
            <div className="flex min-w-0 flex-[1_1_180px] flex-col gap-1 md:flex-[1_1_240px] md:gap-1.5">
              <h2 className="text-[15px] font-semibold leading-snug md:text-[17px]">
                <Link href={`/product/${p.id}`} className="underline-offset-4 hover:underline">{p.name}</Link>
              </h2>
              <span className="flex flex-wrap items-center gap-x-2 gap-y-1 md:flex-col md:items-start md:gap-1.5">
              <span className="text-[13px] text-muted-foreground">
                {p.spec ? `${p.spec} · ` : ""}за {p.unit}
              </span>
              {p.in_stock ? (
                <span className="badge self-start bg-emerald-50 text-emerald-800">На складе</span>
              ) : (
                <span className="badge self-start bg-amber-50 text-amber-900">
                  Под заказ{p.lead_time_days ? ` · ${p.lead_time_days} дн.` : ""}
                </span>
              )}
              </span>
            </div>
            {isOnRequest(p.price_kzt) ? (
              <>
                <span className="flex-[0_1_200px] text-base font-semibold">{ON_REQUEST}</span>
                <AskPrice productId={p.id} name={p.name} />
              </>
            ) : p.price_kzt === null ? (
              <>
                <span className="flex-[0_1_200px] text-base font-semibold">Цена после входа</span>
                <Link href="/login" className="btn-signal">Войти и узнать цену</Link>
              </>
            ) : (
              <>
                <div className="flex flex-[1_1_100%] flex-col gap-1 md:flex-[0_1_200px]">
                  <span className="text-lg font-bold tabular-nums md:text-xl">{formatTenge(p.price_kzt)}</span>
                  {tier && (
                    <span className="text-[13px] text-muted-foreground">
                      опт от {tier.min_qty} {p.unit}: <b className="text-foreground">{formatTenge(tier.price_kzt)}</b>
                    </span>
                  )}
                </div>
                <AddToCart compact productId={p.id} name={p.name} unit={p.unit} priceKzt={p.price_kzt} tiers={p.price_tiers.map((t) => ({ minQty: t.min_qty, priceKzt: t.price_kzt }))} />
              </>
            )}
          </article>
        );
      })}
    </div>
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
