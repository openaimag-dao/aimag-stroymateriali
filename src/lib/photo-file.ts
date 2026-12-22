/** Артикул из имени файла: «mkt-vvgng-3x2.5.jpg», «MKT-VVGNG-3X2.5 (2).jpeg» → товар с этим артикулом. */
export function matchSku<T extends { sku: string }>(fileName: string, products: T[]): T | undefined {
  const key = fileName.replace(/\.[a-z0-9]+$/i, "").replace(/\s*\(\d+\)$/, "").trim().toLowerCase();
  return products.find((p) => p.sku.toLowerCase() === key);
}
