import { describe, expect, it } from "vitest";
import { breadcrumbJsonLd, categoryDescription, clip, jsonLdHtml } from "./seo";

describe("seo", () => {
  it("обрезает длинное описание по словам", () => {
    const out = clip("кабель ".repeat(60), 100);
    expect(out.length).toBeLessThanOrEqual(100);
    expect(out.endsWith("кабель…")).toBe(true);
  });
  it("у подраздела в описании примеры товаров", () => {
    const d = categoryDescription("Кабель и провод", [], ["ВВГнг 3×2,5", "ПВС 2×1,5", "СИП-4", "КГ"]);
    expect(d).toContain("ВВГнг 3×2,5, ПВС 2×1,5, СИП-4.");
    expect(d).not.toContain("КГ.");
  });
  it("нумерует хлебные крошки и экранирует теги", () => {
    expect(breadcrumbJsonLd([{ name: "Каталог", path: "/catalog" }]).itemListElement[0].position).toBe(1);
    expect(jsonLdHtml({ name: "</script>" }).__html).not.toContain("</script>");
  });
});

describe("categoryDescription и длинные названия", () => {
  it("пропускает то, что не помещается, и не обрывает на полуслове", () => {
    const d = categoryDescription("Кабель", [], ["ВВГ", "очень длинное название ".repeat(10), "ПВС"]);
    expect(d).toContain(": ВВГ, ПВС.");
    expect(d).not.toContain("…");
  });
});
