import { describe, expect, it } from "vitest";
import { calcFoundation, validateFoundation, type FoundationInput, type FoundationProducts } from "./foundation-calc";

const prod = (id: string, priceKzt: number) => ({ id, name: id, unit: "т", priceKzt });
const products: FoundationProducts = {
  cement: { ...prod("cement", 2000), unit: "мешок" },
  bar8: prod("bar8", 289000),
  bar10: prod("bar10", 283000),
  bar12: prod("bar12", 290700),
};

const strip: FoundationInput = { type: "strip", length: 40, width: 0.4, height: 0.8, grade: "M250", bar: 12, selfMix: true };
const q = (r: ReturnType<typeof calcFoundation>) => Object.fromEntries(r.lines.map((l) => [l.key, l.qty]));

describe("calcFoundation", () => {
  it("лента 40 м × 0,4 × 0,8, М250, Ø12, замес на месте", () => {
    const r = calcFoundation(strip, products);
    expect(r.volume).toBe(12.8);
    expect(r.concrete).toBe(13.44); // +5 %
    const qty = q(r);
    expect(qty.cement).toBe(78); // 13,44 × 290 = 3 897,6 кг → 77,95 мешка
    expect(qty.gravel).toBe(11.5); // 11,424 м³
    expect(qty.sand).toBe(6.8); // 6,72 м³
    // 4 стержня × 40 м × 1,1 = 176 м × 0,888 = 156,3 кг → 0,16 т
    expect(qty["bar-main"]).toBe(0.16);
    // хомуты: 81 × (2 × (0,3 + 0,7) + 0,2) = 178,2 м × 0,395 = 70,4 кг → 0,08 т
    expect(qty["bar-aux"]).toBe(0.08);
    expect(qty.wire).toBe(3); // 0,227 т × 10 кг
    expect(r.lines.find((l) => l.key === "bar-main")?.product?.id).toBe("bar12");
    expect(r.lines.find((l) => l.key === "gravel")?.product).toBeNull();
    expect(r.warnings).toEqual([]);
  });

  it("широкая лента — 6 стержней", () => {
    const r = calcFoundation({ ...strip, width: 0.5 }, products);
    expect(r.lines.find((l) => l.key === "bar-main")?.basis).toMatch(/^6 стержня/);
  });

  it("плита 10 × 8 × 0,3, готовый бетон", () => {
    const r = calcFoundation({ type: "slab", length: 10, width: 8, height: 0.3, grade: "M300", bar: 12, selfMix: false }, products);
    expect(r.volume).toBe(24);
    expect(r.lines.map((l) => l.key)).toEqual(["concrete", "bar-main", "bar-aux", "wire"]);
    expect(q(r).concrete).toBe(25.2);
    // сетки: L=9,9 W=7,9 → 41 × 9,9 + 51 × 7,9 = 808,8 м × 2 × 1,1 = 1 779,4 м × 0,888 = 1 580 кг
    expect(q(r)["bar-main"]).toBe(1.59);
    expect(r.lines.find((l) => l.key === "bar-aux")?.product?.id).toBe("bar10");
  });

  it("одинаковый диаметр — одна строка арматуры", () => {
    const r = calcFoundation({ ...strip, bar: 8 }, products);
    expect(r.lines.filter((l) => l.key.startsWith("bar"))).toHaveLength(1);
    expect(r.warnings[0]).toMatch(/10–14 мм/);
  });
});

describe("validateFoundation", () => {
  it("границы по типу", () => {
    expect(validateFoundation(strip)).toBeNull();
    expect(validateFoundation({ ...strip, width: 2 })).toMatch(/Ширина ленты/);
    expect(validateFoundation({ ...strip, type: "slab", length: 10, width: 8, height: 1 })).toMatch(/Толщина плиты/);
  });
});
