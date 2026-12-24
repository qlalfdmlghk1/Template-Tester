import { describe, it, expect } from "vitest";
import { getMonthlySolveCounts } from "./monthlySolves";

describe("getMonthlySolveCounts", () => {
  it("해를 넘겨 세고, 안 푼 달은 0으로 채운다", () => {
    const result = getMonthlySolveCounts(["2027-01-02", "2026-12-31", "2026-12-01", "2026-10-30"], "2027-01-05", 3);
    expect(result.map(({ label, count }) => [label, count])).toEqual([["11월", 0], ["12월", 2], ["1월", 1]]);
  });
});
