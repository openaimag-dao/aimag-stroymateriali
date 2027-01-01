export type SortKey = "match" | "cheap" | "expensive";

type Row = { price_kzt: number | null; in_stock: boolean };

/** Сортировка и отбор найденного. «Цена по запросу» при сортировке по цене всегда в конце. */
export function viewResults<T extends Row>(rows: T[], sort: SortKey, stockOnly: boolean): T[] {
  const list = stockOnly ? rows.filter((r) => r.in_stock) : rows;
  if (sort === "match") return list;
  const dir = sort === "cheap" ? 1 : -1;
  return [...list].sort((a, b) => {
    const pa = a.price_kzt || 0;
    const pb = b.price_kzt || 0;
    if (!pa || !pb) return pa ? -1 : pb ? 1 : 0;
    return (pa - pb) * dir;
  });
}
