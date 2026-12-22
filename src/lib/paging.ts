/** Номер страницы из ?page= — всё некорректное считается первой. */
export function parsePage(v: string | string[] | undefined): number {
  const n = Number(Array.isArray(v) ? v[0] : v);
  return Number.isInteger(n) && n > 1 && n <= 10000 ? n : 1;
}

/** Номера для навигации: первая, последняя и соседние; 0 — пропуск («…»). */
export function pageWindow(page: number, pages: number): number[] {
  const show = [...new Set([1, page - 1, page, page + 1, pages])].filter((n) => n >= 1 && n <= pages).sort((a, b) => a - b);
  return show.flatMap((n, i) => (i > 0 && n - show[i - 1] > 1 ? [0, n] : [n]));
}
