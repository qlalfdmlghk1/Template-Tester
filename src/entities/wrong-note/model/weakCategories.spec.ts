import { describe, it, expect } from "vitest";
import { getWeakCategories } from "./weakCategories";

describe("getWeakCategories", () => {
  it("맞힌 문제와 유형 없는 문제는 빼고 많은 순으로 센다", () => {
    const note = (category: string, result: string) => ({ category, result });
    const notes = [note("dp", "wrong"), note("bfs", "timeout"), note("bfs", "wrong"), note("dp", "correct"), note("", "wrong")];
    expect(getWeakCategories(notes)).toEqual([{ name: "BFS", count: 2 }, { name: "DP", count: 1 }]);
    expect(getWeakCategories(notes, 1)).toHaveLength(1);
  });
});
