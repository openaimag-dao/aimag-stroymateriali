import { describe, expect, it } from "vitest";
import { buildMenu } from "./catalog-menu-build";

const sections = [
  { slug: "roofing", name: "Кровля", icon: "Home", items: "" },
  { slug: "metal", name: "Металл", icon: "Construction", items: "" },
];
const cats = [
  { id: 1, parent_id: null, slug: "roofing", name: "Кровля" },
  { id: 2, parent_id: 1, slug: "slate", name: "Шифер" },
  { id: 3, parent_id: null, slug: "metal", name: "Металл" },
];
const groups = [
  { id: "a", name: "Арматура", category_id: 3 },
  { id: "b", name: "Шифер волновой", category_id: 2 },
];

describe("меню каталога", () => {
  it("берёт подразделы, а без них — группы товаров раздела", () => {
    const [roof, metal] = buildMenu(sections, cats, groups);
    expect(roof.links).toEqual([{ name: "Шифер", href: "/catalog/slate" }]);
    expect(metal.links).toEqual([{ name: "Арматура", href: "/catalog/metal#g-a" }]);
  });
  it("без базы оставляет разделы без ссылок", () => {
    expect(buildMenu(sections, [], []).map((s) => s.links.length)).toEqual([0, 0]);
  });
});
