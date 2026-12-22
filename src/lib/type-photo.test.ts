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
