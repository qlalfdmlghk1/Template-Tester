import { describe, expect, it } from "vitest";
import { parseSolve } from "./codetree.api";

describe("코드트리 커밋 읽기", () => {
  const read = (message: string) => parseSolve({ commit: { message, author: { date: "2026-12-28T14:10:00Z" } } });

  it("시간과 메모리를 떼고 문제 이름만 읽는다", () => {
    expect(read("[Passed] 작은 구슬의 이동 (82ms, 21MB)")).toEqual({ title: "작은 구슬의 이동", solvedAt: Date.parse("2026-12-28T23:10:00+09:00") });
    expect(read("[Passed] 복잡복잡 그래프 (2)")?.title).toBe("복잡복잡 그래프 (2)");
  });
  it("맞힌 문제가 아닌 커밋은 넘긴다", () => expect(read("Update README.md")).toBeNull());
});
