/** Количество, набранное руками: «2,5», «1 000». null — пока это не положительное число. */
export function parseQty(raw: string): number | null {
  const s = raw.replace(/\s/g, "").replace(",", ".");
  if (!/^(\d+(\.\d*)?|\.\d+)$/.test(s)) return null;
  const n = Math.round(Number(s) * 1000) / 1000;
  return n > 0 && n <= 1_000_000 ? n : null;
}
