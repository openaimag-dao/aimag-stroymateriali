import { describe, expect, it } from "vitest";
import { calcWalls, validateWalls, type WallProducts, type WallsInput } from "./walls-calc";

const prod = (id: string, priceKzt: number) => ({ id, name: id, unit: "шт", priceKzt });
const products: WallProducts = {
  gkl: prod("gkl", 1330),
  gklv: prod("gklv", 2450),
  profile: prod("profile", 1840),
  screws: prod("screws", 740),
  dowels: prod("dowels", 3140),
  plaster: prod("plaster", 3130),
  primer: prod("primer", 6560),
};

const base: WallsInput = {
  length: 20,
  height: 2.7,
  openings: 4,
  lining: true,
  layers: 1,
  moisture: false,
  plaster: false,
  plasterMm: 10,
  primer: true,
};

const qty = (r: ReturnType<typeof calcWalls>) => Object.fromEntries(r.lines.map((l) => [l.key, l.qty]));

describe("calcWalls", () => {
  it("обшивка 20 м × 2,7 м минус 4 м² проёмов", () => {
    const r = calcWalls(base, products);
    expect(r.area).toBe(50);
    expect(qty(r)).toEqual({ sheets: 19, profile: 34, screws: 1, dowels: 1, primer: 1 });
    // 50 × 1,1 / 3 = 18,3 → 19 листов; 50 × 2 / 3 = 33,3 → 34 профиля; 850 саморезов → 1 кг
    expect(r.lines[0].product?.id).toBe("gkl");
    expect(r.warnings).toEqual([]);
  });

  it("два слоя ГКЛВ", () => {
    const r = calcWalls({ ...base, layers: 2, moisture: true }, products);
    expect(qty(r).sheets).toBe(37); // 50 × 2 × 1,1 / 3 = 36,7
    expect(qty(r).screws).toBe(2); // 1 700 шт
    expect(r.lines[0].product?.id).toBe("gklv");
    expect(r.warnings[0]).toMatch(/3,5×35/);
  });

  it("штукатурка 15 мм без обшивки", () => {
    const r = calcWalls({ ...base, lining: false, plaster: true, plasterMm: 15 }, products);
    expect(r.lines.map((l) => l.key)).toEqual(["plaster", "primer"]);
    expect(qty(r).plaster).toBe(22); // 50 × 15 × 0,85 = 637,5 кг → 21,25 мешка
    expect(calcWalls({ ...base, lining: false, plaster: true, plasterMm: 40 }, products).warnings[0]).toMatch(/30 мм/);
  });

  it("нет товара — строка уходит менеджеру", () => {
    const r = calcWalls(base, { ...products, dowels: undefined });
    expect(r.lines.find((l) => l.key === "dowels")?.product).toBeNull();
  });
});

describe("validateWalls", () => {
  it("границы и проёмы", () => {
    expect(validateWalls(base)).toBeNull();
    expect(validateWalls({ ...base, height: 0 })).toMatch(/Высота/);
    expect(validateWalls({ ...base, openings: 60 })).toMatch(/Проёмы больше/);
  });
});
