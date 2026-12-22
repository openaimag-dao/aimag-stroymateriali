import { describe, expect, it } from "vitest";
import { matchSku } from "./photo-file";

const products = [{ sku: "MKT-VVGNG-3X2.5" }, { sku: "SLATE-W8-52" }];

describe("matchSku", () => {
  it("finds the product by file name, ignoring case, extension and copy number", () => {
    expect(matchSku("mkt-vvgng-3x2.5.JPG", products)).toBe(products[0]);
    expect(matchSku("SLATE-W8-52 (2).jpeg", products)).toBe(products[1]);
  });
  it("returns nothing for an unknown name", () => {
    expect(matchSku("IMG_2041.jpg", products)).toBeUndefined();
  });
});
