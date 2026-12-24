import { describe, expect, it } from "vitest";
import { articles } from "./articles";

describe("статьи", () => {
  it("адреса уникальны, в тексте нет пустых чисел", () => {
    expect(new Set(articles.map((a) => a.slug)).size).toBe(articles.length);
    expect(JSON.stringify(articles)).not.toMatch(/NaN|undefined|Infinity/);
  });
});
