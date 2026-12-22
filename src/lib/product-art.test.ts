import { describe, expect, it } from "vitest";
import { artColor, artKind } from "./product-art";

describe("product art", () => {
  it.each([
    ["Саморез кровельный 4,8×35 RAL 3005, уп. 250 шт", "screw"],
    ["Саморез гипсокартон-металл 3,5×25 мм", "screw"],
    ["Гипсокартон Knauf ГКЛ 12,5 мм", "drywall"],
    ["Шпаклёвка гипсовая Knauf Фуген, 25 кг", "bag"],
    ["J-профиль для винилового сайдинга, 3 м", "siding"],
    ["Профиль потолочный ПП 60×27, 3 м", "profile"],
    ["Кран шаровой латунный 1/2″", "valve"],
    ["Труба ПНД 32 мм для холодной воды", "pipe"],
    ["Дрель-шуруповёрт аккумуляторная Makita DF333DWYE", "tool"],
    ["Бур по бетону SDS-plus 10×160 мм", "disc"],
    ["Пена монтажная профессиональная, 750 мл", "tube"],
    ["Пенопласт ПСБ-С 25, 50 мм", "insulation"],
    ["Шифер «Римский профиль» 1750×930×5,5 мм", "sheet"],
    ["Нечто новое", "box"],
  ])("%s → %s", (name, kind) => expect(artKind(name)).toBe(kind));

  it("takes the metal colour from RAL", () => {
    expect(artColor("Конёк кровельный полиэстер RAL 8017")).toBe("#4a332c");
    expect(artColor("Труба")).toBeNull();
  });
});
