import { describe, expect, it } from "vitest";
import { parsePriceInput } from "./price-input";

describe("parsePriceInput", () => {
  it("понимает пробелы и запятую, пустое поле — по запросу", () => {
    expect(parsePriceInput("1 250,50")).toBe(1250.5);
    expect(parsePriceInput("  ")).toBe(0);
    expect(parsePriceInput("0")).toBe(0);
  });
  it("отклоняет мусор, минус и слишком большие суммы", () => {
    for (const bad of ["abc", "-5", "1e5", "12.345", "200000000"]) expect(parsePriceInput(bad)).toBeNull();
  });
});
