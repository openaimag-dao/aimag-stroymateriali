import { describe, expect, it } from "vitest";
import { chartBuckets, parseAnalytics, parsePeriod } from "./analytics";

describe("analytics", () => {
  it("parsePeriod", () => {
    expect(parsePeriod("7")).toBe(7);
    expect(parsePeriod("90")).toBe(90);
    expect(parsePeriod("5")).toBe(30);
    expect(parsePeriod(undefined)).toBe(30);
  });

  it("parseAnalytics приводит numeric-строки к числам", () => {
    const a = parseAnalytics({
      from: "2026-12-04",
      days: 7,
      totals: { quotes: 2, quotes_sum: "766400.00", invoices: 1, invoices_sum: "185000.00", paid: 1, paid_sum: "185000.00", awaiting_sum: 0, new_companies: 1, conversion_pct: 50.0 },
      daily: [{ day: "2026-12-04", invoices_sum: "0", paid_sum: 0 }],
      top_products: [{ name: "Цемент", unit: "мешок", qty: "100.000", sum_kzt: 185000 }],
      top_clients: [{ company: "ТОО Тест", orders: 1, sum_kzt: "185000.00" }],
    })!;
    expect(a.totals.quotes_sum).toBe(766400);
    expect(a.totals.conversion_pct).toBe(50);
    expect(a.top_products[0].qty).toBe(100);
    expect(a.top_clients[0].sum_kzt).toBe(185000);
    expect(parseAnalytics(null)).toBeNull();
    expect(parseAnalytics({ totals: { conversion_pct: null } })!.totals.conversion_pct).toBeNull();
  });

  it("chartBuckets: по дням до месяца, по неделям для 90 дней", () => {
    const daily = Array.from({ length: 14 }, (_, i) => ({ day: `2026-12-${String(i + 1).padStart(2, "0")}`, invoices_sum: 10, paid_sum: 5 }));
    expect(chartBuckets(daily, 14).buckets).toHaveLength(14);
    const w = chartBuckets(daily, 90);
    expect(w.weekly).toBe(true);
    expect(w.buckets).toEqual([
      { label: "01.12", invoices_sum: 70, paid_sum: 35 },
      { label: "08.12", invoices_sum: 70, paid_sum: 35 },
    ]);
  });
});
