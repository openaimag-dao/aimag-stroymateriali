import ExcelJS from "exceljs";
import { siteConfig, siteUrl } from "@/config/site";
import { isOnRequest, ON_REQUEST } from "@/lib/money";

/** Строка прайса — только то, что и так видно на сайте: цена продажи с НДС, без закупки. */
export type PriceRow = {
  section: string;
  id: string;
  name: string;
  unit: string;
  priceKzt: number;
  inStock: boolean;
  tiers: { minQty: number; priceKzt: number }[];
};

export function tierText(tiers: PriceRow["tiers"], unit: string): string {
  return [...tiers]
    .sort((a, b) => a.minQty - b.minQty)
    .map((t) => `от ${t.minQty} ${unit} — ${t.priceKzt.toLocaleString("ru-RU")} ₸`)
    .join("; ");
}

/** Excel не должен принять название за формулу. */
const safe = (s: string) => (/^[=+\-@]/.test(s) ? `'${s}` : s);

export async function priceListWorkbook(title: string, date: string, rows: PriceRow[]): Promise<ArrayBuffer> {
  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet("Прайс", { views: [{ state: "frozen", ySplit: 4 }] });
  ws.columns = [{ width: 28 }, { width: 70 }, { width: 8 }, { width: 18 }, { width: 34 }, { width: 14 }];
  ws.addRow([`${siteConfig.name} — ${title}`]).font = { bold: true, size: 14 };
  ws.addRow([`Цены с НДС ${siteConfig.vatPct}% на ${date}. ${siteConfig.phone}, ${siteUrl}`]);
  ws.addRow([]);
  ws.addRow(["Раздел", "Наименование", "Ед.", "Цена с НДС, ₸", "Оптом", "Наличие"]).font = { bold: true };
  for (const r of rows) {
    const onRequest = isOnRequest(r.priceKzt);
    const row = ws.addRow([
      r.section,
      safe(r.name),
      r.unit,
      onRequest ? ON_REQUEST : r.priceKzt,
      onRequest ? "" : tierText(r.tiers, r.unit),
      r.inStock ? "На складе" : "Под заказ",
    ]);
    row.getCell(2).value = { text: safe(r.name), hyperlink: `${siteUrl}/product/${r.id}` };
    if (!onRequest) row.getCell(4).numFmt = "# ##0";
  }
  ws.autoFilter = { from: { row: 4, column: 1 }, to: { row: 4, column: 6 } };
  return wb.xlsx.writeBuffer() as Promise<ArrayBuffer>;
}
