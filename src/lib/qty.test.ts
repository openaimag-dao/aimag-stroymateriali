import { describe, expect, it } from "vitest";
import { parseQty } from "./qty";

describe("parseQty", () => {
  it("понимает запятую, пробелы и недописанную дробь", () => {
    expect(parseQty("2,5")).toBe(2.5);
    expect(parseQty("1 000")).toBe(1000);
    expect(parseQty("3.")).toBe(3);
  });
  it("не принимает пустое, ноль и мусор", () => {
    for (const bad of ["", "0", "-2", "abc", "1e5", "2000000"]) expect(parseQty(bad)).toBeNull();
  });
});
