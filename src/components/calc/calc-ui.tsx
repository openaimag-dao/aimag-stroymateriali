"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { Check } from "lucide-react";
import { useCart } from "@/components/cart/cart-provider";
import { formatTenge } from "@/lib/money";

/** Товар в строке расчёта: только публичные поля. */
export type CalcLineProduct = { id: string; name: string; unit: string; priceKzt: number };
export type CalcLineView = { key: string; title: string; basis: string; qty: number; product: CalcLineProduct | null };

export const lineSum = (l: CalcLineView) => (l.product ? l.qty * l.product.priceKzt : 0);

export function NumberField(props: {
  label: string;
  unit: string;
  value: string;
  onChange: (v: string) => void;
  step?: string;
  hint?: string;
}) {
  return (
    <label className="flex flex-col gap-1.5 text-sm font-medium">
      {props.label}
      <span className="flex items-center gap-2">
        <input
          type="number"
          inputMode="decimal"
          step={props.step ?? "0.1"}
          value={props.value}
          onChange={(e) => props.onChange(e.target.value)}
          className="field w-full"
        />
        <span className="w-6 text-steel-500">{props.unit}</span>
      </span>
      {props.hint && <span className="text-xs font-normal text-steel-500">{props.hint}</span>}
    </label>
  );
}

export function Choice<T extends string>(props: {
  legend: string;
  value: T;
  options: { value: T; label: string }[];
  onChange: (v: T) => void;
}) {
  return (
    <fieldset className="flex flex-col gap-1.5 text-sm font-medium">
      <legend className="mb-1.5">{props.legend}</legend>
      <div className="flex flex-wrap gap-2">
        {props.options.map((o) => (
          <button
            key={o.value}
            type="button"
            aria-pressed={props.value === o.value}
            onClick={() => props.onChange(o.value)}
            className={`rounded-lg border px-3.5 py-2 text-sm ${
              props.value === o.value ? "border-signal bg-signal/10 font-semibold" : "border-steel-200 hover:border-steel-400"
            }`}
          >
            {o.label}
          </button>
        ))}
      </div>
    </fieldset>
  );
}

export function Toggle(props: { label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="flex items-center gap-2 text-sm">
      <input type="checkbox" checked={props.checked} onChange={(e) => props.onChange(e.target.checked)} />
      {props.label}
    </label>
  );
}

/** Правая колонка калькулятора: строки, предупреждения, итог и «Добавить всё в корзину». */
export function CalcResultPanel(props: {
  error: string | null;
  stats?: ReactNode;
  lines: CalcLineView[];
  warnings: string[];
  footnote: ReactNode;
  emptyText?: string;
}) {
  const { add } = useCart();
  const [added, setAdded] = useState(false);
  const total = props.lines.reduce((s, l) => s + lineSum(l), 0);
  const buyable = props.lines.filter((l) => l.product && l.qty > 0);

  function addAll() {
    for (const l of buyable) {
      const p = l.product!;
      add({ productId: p.id, name: p.name, unit: p.unit, priceKzt: p.priceKzt, qty: l.qty });
    }
    setAdded(true);
    setTimeout(() => setAdded(false), 2500);
  }

  return (
    <div className="card flex flex-col gap-4 p-6" aria-live="polite">
      {props.error ? (
        <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-800">
          Проверьте размеры. {props.error}
        </p>
      ) : props.lines.length === 0 ? (
        <p className="text-sm text-steel-500">{props.emptyText ?? "Выберите, что посчитать."}</p>
      ) : (
        <>
          {props.stats && <div className="flex flex-wrap gap-x-6 gap-y-1 text-sm text-steel-500">{props.stats}</div>}
          <ul className="flex flex-col divide-y divide-steel-100 border-y border-steel-200">
            {props.lines.map((l) => (
              <li key={l.key} className="flex flex-col gap-1.5 py-3 sm:flex-row sm:items-start sm:justify-between sm:gap-4">
                <div className="min-w-0">
                  {l.product ? (
                    <Link href={`/product/${l.product.id}`} className="font-medium hover:text-signal-800">
                      {l.product.name}
                    </Link>
                  ) : (
                    <span className="font-medium">{l.title} — уточнит менеджер</span>
                  )}
                  <div className="text-xs text-steel-500">{l.basis}</div>
                </div>
                {l.product && (
                  <div className="flex shrink-0 items-baseline justify-between gap-3 text-sm sm:justify-end">
                    <span className="whitespace-nowrap text-steel-500">
                      {l.qty.toLocaleString("ru-RU")} {l.product.unit} × {formatTenge(l.product.priceKzt)}
                    </span>
                    <span className="w-28 whitespace-nowrap text-right font-semibold">{formatTenge(lineSum(l))}</span>
                  </div>
                )}
              </li>
            ))}
          </ul>
          {props.warnings.length > 0 && (
            <ul className="flex flex-col gap-1 rounded-lg bg-amber-50 p-3 text-sm text-amber-900">
              {props.warnings.map((w) => (
                <li key={w}>{w}</li>
              ))}
            </ul>
          )}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="text-sm text-steel-500">Итого с НДС, ориентировочно</div>
              <div className="font-display text-[28px] font-semibold">{formatTenge(total)}</div>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              {added && (
                <Link href="/cart" className="text-sm font-medium text-signal-800 underline-offset-4 hover:underline">
                  Перейти в корзину
                </Link>
              )}
              <button type="button" className="btn-signal h-12 whitespace-nowrap" disabled={!buyable.length} onClick={addAll}>
                {added ? (
                  <>
                    <Check className="h-4 w-4" aria-hidden="true" /> Добавлено
                  </>
                ) : (
                  "Добавить всё в корзину"
                )}
              </button>
            </div>
          </div>
          <p className="text-xs text-steel-500">{props.footnote}</p>
        </>
      )}
    </div>
  );
}
