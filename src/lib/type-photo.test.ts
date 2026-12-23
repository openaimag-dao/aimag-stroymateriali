import { describe, expect, it } from "vitest";
import { typePhotoPath } from "./type-photo";
import { isSamplePhoto, productImageUrl } from "./product-art";

describe("typePhotoPath", () => {
  it("у любого товара из раздела с фото есть картинка", () => {
    expect(typePhotoPath("Нечто без ключевых слов", "metal", null)).toBe("category:metal");
    expect(typePhotoPath("Нечто", "el-other", "electro")).toMatch(/^(type|category):/);
  });
  it("фото для примера отличается от фото товара", () => {
    expect(isSamplePhoto("category:metal")).toBe(true);
    expect(productImageUrl("category:metal")).toBe("/categories/metal.jpg");
    expect(productImageUrl("type:lamp")).toBe("/types/lamp.jpg");
    expect(isSamplePhoto("shared/1.jpg")).toBe(false);
  });
});

describe("правила подбора по названию", () => {
  const photo = (name: string, sub: string, root = "electro") => typePhotoPath(name, sub, root);
  it("автомат с «ВЫКЛ» в названии не получает фото выключателя", () => {
    expect(photo("404025 АВТ. ВЫКЛ. TX3 1П 6А", "el-breakers")).toBe("type:breaker");
  });
  it("анкерный зажим не получает фото дюбелей, а сигнальная лампа — фото бытовой", () => {
    expect(photo("Зажим анкерный ЗАБ 16-25", "el-fittings")).not.toBe("type:anchor");
    expect(photo("Лампа сигн. 230В", "el-other")).not.toBe("type:lamp");
  });
  it("если фото типа нет, берётся фото раздела", () => {
    expect(photo("УЗО-неизвестное трансформатор", "el-other")).toBe("category:electro");
  });
});

describe("арматура для кабеля", () => {
  it("клеммник получают только клеммы, муфта остаётся с фото раздела", () => {
    expect(typePhotoPath("Клеммник 12-парный", "el-fittings", "electro")).toBe("type:terminal");
    expect(typePhotoPath("4ПСТ 1-70/120 муфта", "el-fittings", "electro")).toBe("category:electro");
  });
});

describe("исключения по названию", () => {
  it("не даёт чужое фото похожим названиям", () => {
    expect(typePhotoPath("Терм. изол. перчатка 4ТПИ-25/50", "el-cable", "electro")).not.toBe("type:gloves");
    expect(typePhotoPath("Отбойный молоток 1700 Вт", "power-tools", "tools")).not.toBe("type:hammer");
    expect(typePhotoPath("Жидкие гвозди 300 мл", "foam-sealants", "paint")).toBe("type:sealant");
    expect(typePhotoPath("Колеса для тачки", "hand-tools", "tools")).not.toBe("type:scaffold");
    expect(typePhotoPath("Перчатки ПВХ", "gloves", "ppe")).toBe("type:gloves");
  });
});
