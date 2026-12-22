/** Артикул из имени файла: «mkt-vvgng-3x2.5.jpg», «SLATE-W8-52 (2).jpeg» → «…» без расширения и номера копии. */
export function skuFromFile(fileName: string): string {
  return fileName.replace(/\.[a-z0-9]+$/i, "").replace(/\s*\(\d+\)$/, "").trim();
}

/** Какие артикулы искать: как назван файл и с префиксом «EL-» (поставщик называет фото своим кодом). */
export function skuCandidates(fileName: string): string[] {
  const key = skuFromFile(fileName);
  return !key ? [] : /^el-/i.test(key) ? [key] : [key, `EL-${key}`];
}

/** Шаблон для ilike без подстановочных знаков из пользовательского ввода. */
export const likeEscape = (s: string) => s.replace(/[\\%_]/g, "\\$&");

/** Слова поискового запроса: товар должен содержать каждое. */
export const searchWords = (q: string) => q.trim().split(/\s+/).filter(Boolean).slice(0, 6);
