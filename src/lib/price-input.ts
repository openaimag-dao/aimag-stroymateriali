/** Цена из поля админки: «1 250,50» → 1250.5; пусто или 0 → 0 («по запросу»); мусор → null. */
export function parsePriceInput(raw: string): number | null {
  const s = raw.replace(/\s/g, "").replace(",", ".");
  if (s === "") return 0;
  if (!/^\d+(\.\d{1,2})?$/.test(s)) return null;
  const n = Number(s);
  return n <= 100_000_000 ? n : null;
}
