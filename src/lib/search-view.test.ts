import { describe, expect, it } from "vitest";
import { viewResults } from "./search-view";

const rows = [
  { id: 1, price_kzt: 500, in_stock: false },
  { id: 2, price_kzt: 0, in_stock: true },
  { id: 3, price_kzt: 100, in_stock: true },
];
const ids = (r: typeof rows) => r.map((x) => x.id);

describe("viewResults", () => {
  it("по соответствию порядок не меняется", () => expect(ids(viewResults(rows, "match", false))).toEqual([1, 2, 3]));
  it("по цене: «по запросу» в конце в обе стороны", () => {
    expect(ids(viewResults(rows, "cheap", false))).toEqual([3, 1, 2]);
    expect(ids(viewResults(rows, "expensive", false))).toEqual([1, 3, 2]);
  });
  it("только на складе", () => expect(ids(viewResults(rows, "match", true))).toEqual([2, 3]));
});
