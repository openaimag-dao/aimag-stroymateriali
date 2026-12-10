/** Разбор ответа staff_sales_analytics и вспомогательные расчёты для графика. */
export type Analytics = {
  from: string;
  days: number;
  totals: {
    quotes: number;
    quotes_sum: number;
    invoices: number;
    invoices_sum: number;
    paid: number;
    paid_sum: number;
    awaiting_sum: number;
    new_companies: number;
    conversion_pct: number | null;
  };
  daily: { day: string; invoices_sum: number; paid_sum: number }[];
  top_products: { name: string; unit: string; qty: number; sum_kzt: number }[];
  top_clients: { company: string; orders: number; sum_kzt: number }[];
};

export const PERIODS = [7, 30, 90] as const;

export function parsePeriod(v: string | undefined): (typeof PERIODS)[number] {
  const n = Number(v);
  return (PERIODS as readonly number[]).includes(n) ? (n as (typeof PERIODS)[number]) : 30;
}

const n = (v: unknown) => (v === null || v === undefined ? 0 : Number(v));

export function parseAnalytics(raw: unknown): Analytics | null {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as Record<string, unknown>;
  const t = (r.totals ?? {}) as Record<string, unknown>;
  return {
    from: String(r.from ?? ""),
    days: n(r.days),
    totals: {
      quotes: n(t.quotes),
      quotes_sum: n(t.quotes_sum),
      invoices: n(t.invoices),
      invoices_sum: n(t.invoices_sum),
      paid: n(t.paid),
      paid_sum: n(t.paid_sum),
      awaiting_sum: n(t.awaiting_sum),
      new_companies: n(t.new_companies),
      conversion_pct: t.conversion_pct === null || t.conversion_pct === undefined ? null : Number(t.conversion_pct),
    },
    daily: ((r.daily ?? []) as Record<string, unknown>[]).map((d) => ({
      day: String(d.day),
      invoices_sum: n(d.invoices_sum),
      paid_sum: n(d.paid_sum),
    })),
    top_products: ((r.top_products ?? []) as Record<string, unknown>[]).map((p) => ({
      name: String(p.name),
      unit: String(p.unit),
      qty: n(p.qty),
      sum_kzt: n(p.sum_kzt),
    })),
    top_clients: ((r.top_clients ?? []) as Record<string, unknown>[]).map((c) => ({
      company: String(c.company),
      orders: n(c.orders),
      sum_kzt: n(c.sum_kzt),
    })),
  };
}

/** Дни для графика: при 90 днях — по неделям, чтобы столбики были читаемы. */
export function chartBuckets(daily: Analytics["daily"], days: number) {
  const size = days > 31 ? 7 : 1;
  const out: { label: string; invoices_sum: number; paid_sum: number }[] = [];
  for (let i = 0; i < daily.length; i += size) {
    const chunk = daily.slice(i, i + size);
    const [, m, d] = chunk[0].day.split("-");
    out.push({
      label: `${d}.${m}`,
      invoices_sum: chunk.reduce((s, x) => s + x.invoices_sum, 0),
      paid_sum: chunk.reduce((s, x) => s + x.paid_sum, 0),
    });
  }
  return { buckets: out, weekly: size === 7 };
}
