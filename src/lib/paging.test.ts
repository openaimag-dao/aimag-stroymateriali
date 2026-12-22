import { describe, expect, it } from "vitest";
import { pageWindow, parsePage } from "./paging";

describe("parsePage", () => {
  it("treats anything odd as page 1", () => {
    for (const v of [undefined, "", "0", "-3", "1.5", "abc", "99999999"]) expect(parsePage(v)).toBe(1);
    expect(parsePage("7")).toBe(7);
    expect(parsePage(["3", "4"])).toBe(3);
  });
});

describe("pageWindow", () => {
  it("shows ends, neighbours and gaps", () => {
    expect(pageWindow(1, 3)).toEqual([1, 2, 3]);
    expect(pageWindow(10, 40)).toEqual([1, 0, 9, 10, 11, 0, 40]);
    expect(pageWindow(1, 40)).toEqual([1, 2, 0, 40]);
  });
});
