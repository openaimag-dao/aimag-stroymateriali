import { describe, expect, it } from "vitest";
import { parseChanges, parsePoints, pctChange, stepChart, summarize } from "./price-history";

const pts = parsePoints([
  { changed_at: "2026-09-01T00:00:00Z", price_kzt: "1000.00" },
  { changed_at: "2026-10-01T00:00:00Z", price_kzt: "1100.00" },
  { changed_at: "bad", price_kzt: 5 },
  { changed_at: "2026-11-01T00:00:00Z", price_kzt: 1050 },
]);

describe("price history", () => {
  it("parses and sorts points, drops broken ones", () => {
    expect(pts.map((p) => p.priceKzt)).toEqual([1000, 1100, 1050]);
    expect(parsePoints(null)).toEqual([]);
  });

  it("pctChange", () => {
    expect(pctChange(1000, 1100)).toBe(10);
    expect(pctChange(1000, 950)).toBe(-5);
    expect(pctChange(0, 10)).toBeNull();
    expect(pctChange(3000, 3001)).toBe(0);
  });

  it("summarizes the period", () => {
    expect(summarize(pts, 1050)).toEqual({ first: 1000, current: 1050, min: 1000, max: 1100, changePct: 5, changes: 2 });
    expect(summarize([], 700)).toMatchObject({ changePct: null, changes: 0, min: 700 });
    const flat = parsePoints([{ changed_at: "2026-09-01T00:00:00Z", price_kzt: 500 }]);
    expect(summarize(flat, 500)).toMatchObject({ changePct: 0, changes: 0 });
  });

  it("builds a step line ending at now", () => {
    const c = stepChart(pts, 1050, new Date("2026-12-01T00:00:00Z"), 300, 100)!;
    expect(c.path.startsWith("M0 ")).toBe(true);
    expect(c.path).toContain("H300");
    expect(c.dots).toHaveLength(2);
    expect(c.yMin).toBeLessThan(1000);
    expect(c.yMax).toBeGreaterThan(1100);
    // все координаты внутри области
    for (const n of c.path.match(/-?\d+(\.\d+)?/g)!.map(Number)) {
      expect(n).toBeGreaterThanOrEqual(0);
      expect(n).toBeLessThanOrEqual(300);
    }
  });

  it("flat price is drawn mid-height, empty history gives no chart", () => {
    const c = stepChart([{ at: "2026-09-01T00:00:00Z", priceKzt: 500 }], 500, new Date("2026-12-01T00:00:00Z"), 300, 100)!;
    expect(c.path).toBe("M0 50 H300");
    expect(stepChart([], 1, new Date(), 300, 100)).toBeNull();
  });

  it("parses my_price_changes rows", () => {
    const [r] = parseChanges([
      { product_id: "a", name: "Цемент М400", unit: "меш", last_quoted_at: "2026-10-01", last_quote_number: "КП-261001-01",
        price_then: "2500", price_now: "2650", change_pct: "6.0", is_active: true },
    ]);
    expect(r).toMatchObject({ priceThen: 2500, priceNow: 2650, changePct: 6, isActive: true });
  });
});
