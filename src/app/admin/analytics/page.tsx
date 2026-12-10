import Link from "next/link";
import { requireStaff } from "@/lib/staff";
import { formatTenge } from "@/lib/money";
import { chartBuckets, parseAnalytics, parsePeriod, PERIODS } from "@/lib/analytics";

type Props = { searchParams: Promise<{ days?: string }> };

const tenge = (v: number) => formatTenge(Math.round(v));
const qty = (v: number) => v.toLocaleString("ru-RU", { maximumFractionDigits: 2 });

export default async function AdminAnalyticsPage({ searchParams }: Props) {
  const { supabase } = await requireStaff();
  const days = parsePeriod((await searchParams).days);
  const { data, error } = await supabase.rpc("staff_sales_analytics", { p_days: days });
  const a = parseAnalytics(data);

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-[28px] font-semibold">Аналитика продаж</h1>
        <nav aria-label="Период" className="flex gap-1.5">
          {PERIODS.map((p) => (
            <Link
              key={p}
              href={`/admin/analytics?days=${p}`}
              aria-current={p === days ? "page" : undefined}
              className={`rounded-lg border px-3 py-1.5 text-sm ${p === days ? "border-signal bg-signal/10 font-semibold" : "border-steel-200 hover:border-steel-400"}`}
            >
              {p} дней
            </Link>
          ))}
        </nav>
      </div>

      {(error || !a) && (
        <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-800">
          Не удалось загрузить аналитику{error ? `: ${error.message}` : ""}.
        </p>
      )}

      {a && (
        <>
          <div className="grid grid-cols-[repeat(auto-fit,minmax(190px,1fr))] gap-4">
            <Tile label="КП выставлено" value={String(a.totals.quotes)} sub={tenge(a.totals.quotes_sum)} />
            <Tile label="Счетов выставлено" value={String(a.totals.invoices)} sub={tenge(a.totals.invoices_sum)} />
            <Tile label="Оплачено" value={tenge(a.totals.paid_sum)} sub={`${a.totals.paid} ${a.totals.paid === 1 ? "счёт" : "счетов"}`} />
            <Tile
              label="КП → счёт"
              value={a.totals.conversion_pct === null ? "—" : `${a.totals.conversion_pct.toLocaleString("ru-RU")}%`}
              sub="доля КП, по которым выставлен счёт"
            />
            <Tile label="Ждут оплаты сейчас" value={tenge(a.totals.awaiting_sum)} sub="все неоплаченные счета" />
            <Tile label="Новых компаний" value={String(a.totals.new_companies)} sub="зарегистрировались по БИН" />
          </div>

          <SalesChart daily={a.daily} days={a.days} />

          <div className="grid gap-5 xl:grid-cols-2">
            <section aria-labelledby="tp-h" className="card overflow-x-auto p-5">
              <h2 id="tp-h" className="mb-3 text-[17px] font-semibold">Ходовые товары по счетам</h2>
              {a.top_products.length === 0 ? (
                <p className="text-sm text-steel-500">Счетов за период нет.</p>
              ) : (
                <table className="w-full min-w-[420px] text-sm">
                  <thead>
                    <tr className="text-left text-steel-500">
                      <th className="pb-2 font-medium">Товар</th>
                      <th className="pb-2 text-right font-medium">Кол-во</th>
                      <th className="pb-2 text-right font-medium">Сумма</th>
                    </tr>
                  </thead>
                  <tbody>
                    {a.top_products.map((p) => (
                      <tr key={p.name + p.unit} className="border-t border-steel-100">
                        <td className="py-2 pr-3">{p.name}</td>
                        <td className="whitespace-nowrap py-2 pr-3 text-right tabular-nums">{qty(p.qty)} {p.unit}</td>
                        <td className="whitespace-nowrap py-2 text-right font-medium tabular-nums">{tenge(p.sum_kzt)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </section>
            <section aria-labelledby="tc-h" className="card overflow-x-auto p-5">
              <h2 id="tc-h" className="mb-3 text-[17px] font-semibold">Крупные клиенты по счетам</h2>
              {a.top_clients.length === 0 ? (
                <p className="text-sm text-steel-500">Счетов за период нет.</p>
              ) : (
                <table className="w-full min-w-[380px] text-sm">
                  <thead>
                    <tr className="text-left text-steel-500">
                      <th className="pb-2 font-medium">Компания</th>
                      <th className="pb-2 text-right font-medium">Счетов</th>
                      <th className="pb-2 text-right font-medium">Сумма</th>
                    </tr>
                  </thead>
                  <tbody>
                    {a.top_clients.map((c) => (
                      <tr key={c.company} className="border-t border-steel-100">
                        <td className="py-2 pr-3">{c.company}</td>
                        <td className="py-2 pr-3 text-right tabular-nums">{c.orders}</td>
                        <td className="whitespace-nowrap py-2 text-right font-medium tabular-nums">{tenge(c.sum_kzt)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </section>
          </div>
          <p className="text-xs text-steel-500">
            С {a.from.split("-").reverse().join(".")} по сегодня, время Алматы. Счета — по дате выставления без отменённых, оплаты — по дате
            оплаты. Суммы с НДС.
          </p>
        </>
      )}
    </>
  );
}

function Tile({ label, value, sub }: { label: string; value: string; sub: string }) {
  return (
    <div className="card flex flex-col gap-1 p-5">
      <span className="text-sm text-steel-500">{label}</span>
      <span className="text-2xl font-bold tabular-nums">{value}</span>
      <span className="text-xs text-steel-500">{sub}</span>
    </div>
  );
}

function SalesChart({ daily, days }: { daily: { day: string; invoices_sum: number; paid_sum: number }[]; days: number }) {
  const { buckets, weekly } = chartBuckets(daily, days);
  const max = Math.max(1, ...buckets.map((b) => Math.max(b.invoices_sum, b.paid_sum)));
  const empty = buckets.every((b) => b.invoices_sum === 0 && b.paid_sum === 0);
  const labelEvery = Math.ceil(buckets.length / 10);

  return (
    <section aria-labelledby="chart-h" className="card flex flex-col gap-3 p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="chart-h" className="text-[17px] font-semibold">Продажи {weekly ? "по неделям" : "по дням"}</h2>
        <div className="flex gap-4 text-xs text-steel-500">
          <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm bg-steel-300" aria-hidden="true" /> Выставлено счетов</span>
          <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm bg-signal" aria-hidden="true" /> Оплачено</span>
        </div>
      </div>
      {empty ? (
        <p className="py-8 text-center text-sm text-steel-500">За период продаж нет — график появится с первыми счетами.</p>
      ) : (
        <div className="flex h-48 items-end gap-1" role="img" aria-label={`Продажи за ${days} дней: выставлено и оплачено`}>
          {buckets.map((b, i) => (
            <div key={b.label} className="flex h-full min-w-0 flex-1 flex-col justify-end gap-1">
              <div className="flex h-full items-end justify-center gap-[2px]">
                <div
                  className="w-1/2 max-w-[14px] rounded-t-sm bg-steel-300"
                  style={{ height: `${(b.invoices_sum / max) * 100}%` }}
                  title={`${b.label}: выставлено ${tenge(b.invoices_sum)}`}
                />
                <div
                  className="w-1/2 max-w-[14px] rounded-t-sm bg-signal"
                  style={{ height: `${(b.paid_sum / max) * 100}%` }}
                  title={`${b.label}: оплачено ${tenge(b.paid_sum)}`}
                />
              </div>
              <span className="h-4 truncate text-center text-[10px] text-steel-500">{i % labelEvery === 0 ? b.label : ""}</span>
            </div>
          ))}
        </div>
      )}
      {!empty && <p className="text-xs text-steel-500">Максимум за {weekly ? "неделю" : "день"}: {tenge(max)}</p>}
    </section>
  );
}
