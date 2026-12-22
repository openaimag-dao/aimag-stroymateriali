import { describe, expect, it } from "vitest";
import { likeEscape, searchWords, skuCandidates, skuFromFile } from "./photo-file";

describe("photo file names", () => {
  it("drops the extension and the copy number", () => {
    expect(skuFromFile("SLATE-W8-52 (2).jpeg")).toBe("SLATE-W8-52");
  });
  it("also tries the supplier code with the EL- prefix", () => {
    expect(skuCandidates("10452.jpg")).toEqual(["10452", "EL-10452"]);
    expect(skuCandidates("el-10452.png")).toEqual(["el-10452"]);
    expect(skuCandidates(".jpg")).toEqual([]);
  });
  it("escapes wildcards and splits the query into words", () => {
    expect(likeEscape("50%_a")).toBe("50\\%\\_a");
    expect(searchWords("  саморез   кровельный ")).toEqual(["саморез", "кровельный"]);
  });
});
