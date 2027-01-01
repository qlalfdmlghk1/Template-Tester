import { describe, expect, it } from "vitest";
import { PLANNED_PROBLEMS } from "./codingPlan";
import { getRoadmap } from "./roadmap";

const base = { todayKey: "2027-01-13", jsTest: null, solved: [], skippedUrls: new Set<string>() };
const urls = PLANNED_PROBLEMS.map(({ url }) => ({ url }));

describe("로드맵", () => {
  it("첫 주는 JS 문법, 그 뒤로는 그 주에 푸는 유형을 적는다", () => {
    const weeks = getRoadmap(base);
    expect(weeks[0]).toMatchObject({ order: 1, range: ["2026-12-28", "2027-01-03"], topics: ["JS 기본 문법"], total: 6 });
    expect(weeks[1].topics).toEqual(["dx dy, 구간 칠하기"]);
    expect(weeks.slice(1).reduce((sum, { total }) => sum + total, 0)).toBe(PLANNED_PROBLEMS.length);
  });
  it("지난 주에 남았는지, 다음 주 것을 미리 했는지 안다", () => {
    expect(getRoadmap(base).slice(0, 4).map(({ status }) => status)).toEqual(["left", "left", "current", "planned"]);
    const ahead = getRoadmap({ ...base, todayKey: "2027-01-04", solved: urls.slice(0, 8) });
    expect(ahead.slice(1, 4).map(({ status }) => status)).toEqual(["done", "ahead", "planned"]);
  });
  it("뺀 문제는 세지 않고, 목표일을 넘긴 주를 표시한다", () => {
    expect(getRoadmap(base).at(-1)!.isOver).toBe(true);
    const skipped = getRoadmap({ ...base, skippedUrls: new Set(urls.slice(0, 2).map(({ url }) => url)) });
    expect(skipped[1].total).toBe(getRoadmap(base)[1].total - 2);
  });
});
