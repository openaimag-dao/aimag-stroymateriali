/**
 * История цен: разбор ответов catalog_price_history / my_price_changes и построение
 * ступенчатого графика (цена держится до следующего изменения).
 */
export type PricePoint = { at: string; priceKzt: number };

export type PriceChange = {
  productId: string;
  name: string;
  unit: string;
  lastQuotedAt: string;
  lastQuoteNumber: string;
  priceThen: number;
  priceNow: number;
  changePct: number | null;
  isActive: boolean;
};

export function parsePoints(raw: unknown): PricePoint[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .map((r: Record<string, unknown>) => ({ at: String(r.changed_at), priceKzt: Number(r.price_kzt) }))
    .filter((p) => Number.isFinite(p.priceKzt) && !Number.isNaN(Date.parse(p.at)))
    .sort((a, b) => Date.parse(a.at) - Date.parse(b.at));
}

export function parseChanges(raw: unknown): PriceChange[] {
  if (!Array.isArray(raw)) return [];
  return raw.map((r: Record<string, unknown>) => ({
    productId: String(r.product_id),
    name: String(r.name),
    unit: String(r.unit),
    lastQuotedAt: String(r.last_quoted_at),
    lastQuoteNumber: String(r.last_quote_number),
    priceThen: Number(r.price_then),
    priceNow: Number(r.price_now),
    changePct: r.change_pct === null || r.change_pct === undefined ? null : Number(r.change_pct),
    isActive: Boolean(r.is_active),
  }));
}

/** Изменение в процентах с одним знаком после запятой; null, если не с чем сравнить. */
export function pctChange(from: number, to: number): number | null {
  if (!(from > 0)) return null;
  return Math.round(((to - from) / from) * 1000) / 10;
}

export type PriceSummary = {
  first: number;
  current: number;
  min: number;
  max: number;
  changePct: number | null;
  changes: number; // сколько раз цена менялась за период
};

/** Итог за период; current — текущая цена товара (последняя точка может отставать, если истории нет). */
export function summarize(points: PricePoint[], current: number): PriceSummary {
  const prices = points.map((p) => p.priceKzt);
  if (prices.length === 0) return { first: current, current, min: current, max: current, changePct: null, changes: 0 };
  const all = [...prices, current];
  let changes = 0;
  for (let i = 1; i < all.length; i++) if (all[i] !== all[i - 1]) changes++;
  return {
    first: prices[0],
    current,
    min: Math.min(...all),
    max: Math.max(...all),
    changePct: changes > 0 ? pctChange(prices[0], current) : 0,
    changes,
  };
}

export type StepChart = { path: string; area: string; yMin: number; yMax: number; dots: { x: number; y: number }[] };

/**
 * Ступенчатая линия в координатах width × height: от первой точки до now.
 * Ось Y с запасом 10% от размаха, чтобы плоская цена не прилипала к краю.
 */
export function stepChart(points: PricePoint[], current: number, now: Date, width: number, height: number): StepChart | null {
  if (points.length === 0) return null;
  const t0 = Date.parse(points[0].at);
  const t1 = Math.max(now.getTime(), t0 + 1);
  const series = [...points, { at: new Date(t1).toISOString(), priceKzt: current }];
  const prices = series.map((p) => p.priceKzt);
  const lo = Math.min(...prices);
  const hi = Math.max(...prices);
  const pad = hi === lo ? Math.max(hi * 0.05, 1) : (hi - lo) * 0.1;
  const yMin = Math.max(0, lo - pad);
  const yMax = hi + pad;
  const x = (at: string) => ((Date.parse(at) - t0) / (t1 - t0)) * width;
  const y = (v: number) => height - ((v - yMin) / (yMax - yMin)) * height;
  const r = (n: number) => Math.round(n * 10) / 10;

  let d = `M0 ${r(y(series[0].priceKzt))}`;
  const dots: { x: number; y: number }[] = [];
  for (let i = 1; i < series.length; i++) {
    const xi = r(x(series[i].at));
    d += ` H${xi}`;
    if (series[i].priceKzt !== series[i - 1].priceKzt) {
      d += ` V${r(y(series[i].priceKzt))}`;
      dots.push({ x: xi, y: r(y(series[i].priceKzt)) });
    }
  }
  return { path: d, area: `${d} V${height} H0 Z`, yMin, yMax, dots };
}
