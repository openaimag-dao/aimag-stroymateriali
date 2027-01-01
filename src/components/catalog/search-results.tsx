"use client";

import { useSearchParams } from "next/navigation";
import { useState } from "react";
import type { Product } from "@/lib/catalog";
import { viewResults, type SortKey } from "@/lib/search-view";
import { ProductList } from "@/components/catalog/product-list";

const STEP = 24;
const LIMIT = 200; // столько отдаёт поиск за раз

const sorts: { id: SortKey; name: string }[] = [
  { id: "match", name: "По соответствию" },
  { id: "cheap", name: "Сначала дешевле" },
  { id: "expensive", name: "Сначала дороже" },
];

/** Выдача поиска порциями. Сортировка и число показанных живут в адресе: «Назад» из товара их сохраняет. */
export function SearchResults({ products }: { products: Product[] }) {
  const params = useSearchParams();
  const [sort, setSort] = useState<SortKey>(() => sorts.find((s) => s.id === params.get("sort"))?.id ?? "match");
  const [stockOnly, setStockOnly] = useState(params.get("stock") === "1");
  const [shown, setShown] = useState(() => Math.max(STEP, Number(params.get("n")) || STEP));

  function apply(next: { sort?: SortKey; stockOnly?: boolean; shown?: number }) {
    const s = next.sort ?? sort;
    const st = next.stockOnly ?? stockOnly;
    const n = next.shown ?? STEP; // новый порядок — снова с начала
    setSort(s);
    setStockOnly(st);
    setShown(n);
    const url = new URL(window.location.href);
    for (const [k, v] of [["sort", s === "match" ? "" : s], ["stock", st ? "1" : ""], ["n", n > STEP ? String(n) : ""]]) {
      if (v) url.searchParams.set(k, v);
      else url.searchParams.delete(k);
    }
    window.history.replaceState(null, "", url);
  }

  const list = viewResults(products, sort, stockOnly);
  const full = products.length >= LIMIT;

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <p className="mr-auto text-[15px] font-semibold" role="status">
          {full ? `Показываем первые ${LIMIT} — уточните запрос` : `Найдено: ${list.length}`}
        </p>
        {products.some((p) => p.in_stock) && (
          <label className="flex min-h-11 items-center gap-2 text-[15px]">
            <input type="checkbox" className="h-5 w-5" checked={stockOnly} onChange={(e) => apply({ stockOnly: e.target.checked })} />
            На складе
          </label>
        )}
        <select aria-label="Порядок" className="field w-auto" value={sort} onChange={(e) => apply({ sort: e.target.value as SortKey })}>
          {sorts.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </select>
      </div>
      {list.length > 0 && <ProductList result={{ status: "ok", products: list.slice(0, shown) }} />}
      {list.length > shown && (
        <button type="button" className="btn-outline h-12" onClick={() => apply({ shown: shown + STEP })}>
          Показать ещё {Math.min(STEP, list.length - shown)}
        </button>
      )}
    </div>
  );
}
