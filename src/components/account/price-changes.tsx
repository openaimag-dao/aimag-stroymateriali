import Link from "next/link";
import { formatTenge } from "@/lib/money";
import { formatDocDate } from "@/lib/documents";
import type { PriceChange } from "@/lib/price-history";

const SHOWN = 12;

/** Кабинет: как изменились каталожные цены на товары из КП компании с даты последнего КП. */
export function PriceChanges({ changes }: { changes: PriceChange[] }) {
  if (changes.length === 0) return null;
  const changed = changes.filter((c) => c.priceNow !== c.priceThen);
  const same = changes.length - changed.length;
  const up = changed.filter((c) => c.priceNow > c.priceThen).length;
  const down = changed.length - up;

  return (
    <section aria-labelledby="prices-h" className="card overflow-hidden">
      <div className="flex flex-col gap-1 px-6 pb-2 pt-5">
        <h2 id="prices-h" className="text-[19px] font-semibold">Цены на ваши товары</h2>
        <p className="text-sm text-muted-foreground">
          {changed.length === 0
            ? `Цены на ${changes.length} ${plural(changes.length, "товар", "товара", "товаров")} из ваших КП не менялись.`
            : `С вашего последнего КП: подорожало ${up}, подешевело ${down}${same ? `, без изменений ${same}` : ""}. Каталожные цены с НДС, без скидки и оптовых уровней.`}
        </p>
      </div>
      {changed.length > 0 && (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] border-collapse text-[15px]">
            <thead>
              <tr className="text-left text-[13px] text-muted-foreground">
                <th scope="col" className="px-6 py-3 font-medium">Товар</th>
                <th scope="col" className="px-3 py-3 text-right font-medium">Было</th>
                <th scope="col" className="px-3 py-3 text-right font-medium">Сейчас</th>
                <th scope="col" className="px-6 py-3 text-right font-medium">Изменение</th>
              </tr>
            </thead>
            <tbody>
              {changed.slice(0, SHOWN).map((c) => {
                const upward = c.priceNow > c.priceThen;
                return (
                  <tr key={c.productId} className="border-t border-steel-100">
                    <td className="px-6 py-3">
                      {c.isActive ? (
                        <Link href={`/product/${c.productId}`} className="font-semibold underline-offset-4 hover:underline">
                          {c.name}
                        </Link>
                      ) : (
                        <span className="font-semibold">{c.name} <span className="font-normal text-muted-foreground">(снят с продажи)</span></span>
                      )}
                      <div className="text-[13px] text-muted-foreground">
                        КП № {c.lastQuoteNumber} от {formatDocDate(c.lastQuotedAt)}
                      </div>
                    </td>
                    <td className="whitespace-nowrap px-3 py-3 text-right tabular-nums text-muted-foreground">{formatTenge(c.priceThen)}</td>
                    <td className="whitespace-nowrap px-3 py-3 text-right font-medium tabular-nums">
                      {formatTenge(c.priceNow)}
                      <span className="text-[13px] font-normal text-muted-foreground">/{c.unit}</span>
                    </td>
                    <td className={`whitespace-nowrap px-6 py-3 text-right font-semibold tabular-nums ${upward ? "text-red-700" : "text-emerald-700"}`}>
                      {upward ? "▲ +" : "▼ "}
                      {c.changePct ?? "—"}%
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {changed.length > SHOWN && (
            <p className="px-6 pb-4 pt-1 text-[13px] text-muted-foreground">И ещё {changed.length - SHOWN} — показаны самые заметные изменения.</p>
          )}
        </div>
      )}
    </section>
  );
}

function plural(n: number, one: string, few: string, many: string) {
  const m10 = n % 10;
  const m100 = n % 100;
  if (m10 === 1 && m100 !== 11) return one;
  if (m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14)) return few;
  return many;
}
