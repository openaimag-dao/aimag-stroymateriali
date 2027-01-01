import { formatTenge } from "@/lib/money";
import { formatDocDate } from "@/lib/documents";
import { type PricePoint, stepChart, summarize } from "@/lib/price-history";

const W = 560;
const H = 120;

/** Блок «Динамика цены» на странице товара: ступенчатый график и итог за период. */
export function PriceHistory({ points, current, unit, days }: { points: PricePoint[]; current: number; unit: string; days: number }) {
  if (points.length === 0) return null;
  const s = summarize(points, current);
  if (s.changes === 0) return null; // цена не менялась — показывать нечего
  const chart = stepChart(points, current, new Date(), W, H);
  const since = formatDocDate(points[0].at);
  const trend =
    s.changePct === null || s.changePct === 0
      ? { text: `не менялась с ${since}`, cls: "text-steel-600" }
      : s.changePct > 0
        ? { text: `+${s.changePct}% с ${since}`, cls: "text-red-700" }
        : { text: `${s.changePct}% с ${since}`, cls: "text-emerald-700" };

  return (
    <section aria-labelledby="price-h" className="card flex flex-col gap-3 p-5">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="price-h" className="text-[17px] font-semibold">Динамика цены за {days} дней</h2>
        <span className={`text-sm font-semibold tabular-nums ${trend.cls}`}>{trend.text}</span>
      </div>
      {chart && (
        <svg
          viewBox={`-4 -4 ${W + 8} ${H + 8}`}
          className="h-auto w-full"
          role="img"
          aria-label={`Цена менялась ${s.changes} раз: от ${formatTenge(s.min)} до ${formatTenge(s.max)} за ${unit}`}
        >
          <path d={chart.area} className="fill-signal-50" />
          <path d={chart.path} fill="none" strokeWidth={2} strokeLinejoin="round" className="stroke-steel-700" vectorEffect="non-scaling-stroke" />
          {chart.dots.map((d, i) => (
            <circle key={i} cx={d.x} cy={d.y} r={3.5} className="fill-signal-600" />
          ))}
        </svg>
      )}
      <dl className="flex flex-wrap gap-x-6 gap-y-1 text-sm tabular-nums text-muted-foreground">
        <div>
          <dt className="inline">Мин.: </dt>
          <dd className="inline font-medium text-foreground">{formatTenge(s.min)}</dd>
        </div>
        <div>
          <dt className="inline">Макс.: </dt>
          <dd className="inline font-medium text-foreground">{formatTenge(s.max)}</dd>
        </div>
        <div>
          <dt className="inline">Изменений: </dt>
          <dd className="inline font-medium text-foreground">{s.changes}</dd>
        </div>
      </dl>
      <p className="text-[13px] text-muted-foreground">Каталожная цена с НДС за {unit}, без персональной скидки и оптовых уровней.</p>
    </section>
  );
}
