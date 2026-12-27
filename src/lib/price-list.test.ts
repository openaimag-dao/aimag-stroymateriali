import ExcelJS from "exceljs";
import { describe, expect, it } from "vitest";
import { priceListWorkbook, tierText, type PriceRow } from "./price-list";

const row: PriceRow = { section: "Кровля", id: "1", name: "Шифер", unit: "лист", priceKzt: 2400, inStock: true, tiers: [] };

describe("прайс в Excel", () => {
  it("пишет цену числом, а товар без цены — «по запросу»", async () => {
    const buf = await priceListWorkbook("Кровля", "27.12.2026", [row, { ...row, id: "2", name: "=cmd", priceKzt: 0 }]);
    const wb = new ExcelJS.Workbook();
    await wb.xlsx.load(buf);
    const ws = wb.worksheets[0];
    expect(ws.getRow(5).getCell(4).value).toBe(2400);
    expect(String(ws.getRow(6).getCell(4).value)).toMatch(/запрос/i);
    expect((ws.getRow(6).getCell(2).value as { text: string }).text).toBe("'=cmd");
  });

  it("перечисляет оптовые уровни по возрастанию", () => {
    const text = tierText([{ minQty: 500, priceKzt: 2200 }, { minQty: 100, priceKzt: 2300 }], "лист");
    expect(text.indexOf("от 100")).toBeLessThan(text.indexOf("от 500"));
  });
});
