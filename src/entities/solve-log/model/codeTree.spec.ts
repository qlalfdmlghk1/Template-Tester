import { describe, it, expect } from "vitest";
import { buildCodeTreeIndex, parseCodeTreeMessage } from "./codeTree";
import { toSolveLogs } from "./toSolveLogs";

const PATHS = [
  "trail1/A/B 출력/README.md",
  "trail1/A/B 출력/a-divide-b.js",
  "trail2/작은 구슬의 이동/README.md",
  "trail2/작은 구슬의 이동/small-marble-movement.js",
  "README.md",
];
const commit = (message: string, committedAt: string) => ({ sha: message, message, committedAt });

describe("CodeTree 커밋", () => {
  it("제목과 시간, 메모리를 읽고 제목 속 괄호는 그대로 둔다", () => {
    expect(parseCodeTreeMessage("[Passed] 작은 구슬의 이동 (82ms, 21MB)")).toEqual({ title: "작은 구슬의 이동", runtime: "82 ms", memory: "21 MB" });
    expect(parseCodeTreeMessage("[Passed] 합 (심화) (1ms, 2MB)")?.title).toBe("합 (심화)");
  });
  it("코드 없는 개념 퀴즈와 손으로 만든 커밋은 읽지 않는다", () => {
    expect(parseCodeTreeMessage("[Passed] 해시 퀴즈")).toBeNull();
    expect(parseCodeTreeMessage("코드 정리 (82ms, 21MB)")).toBeNull();
  });
  it("제목에 빗금이 있어도 폴더를 찾는다", () => {
    expect(buildCodeTreeIndex(PATHS).get("A/B 출력")).toEqual({ trail: "Trail 1", path: "trail1/A/B 출력", language: "js" });
  });
  it("풀이 기록으로 바꾸고, 같은 날 다시 푼 문제는 나중 것 하나만 남긴다", () => {
    const logs = toSolveLogs({
      userId: "u",
      repo: { owner: "me", repo: "Code-Tree" },
      treePaths: PATHS,
      commits: [
        commit("[Passed] 작은 구슬의 이동 (82ms, 21MB)", "2026-10-23T04:33:13Z"),
        commit("[Passed] 작은 구슬의 이동 (66ms, 10MB)", "2026-10-23T02:13:33Z"),
        commit("[Passed] A/B 출력 (60ms, 9MB)", "2026-10-22T15:10:00Z"),
        commit("[level 2] Title: 의상, Time: 0.23 ms, Memory: 44.1 MB -BaekjoonHub", "2026-10-01T00:00:00Z"),
      ],
    });
    expect(logs).toHaveLength(3);
    expect(logs[0]).toMatchObject({
      id: "u__codetree__t-작은 구슬의 이동__20261023",
      platform: "codetree",
      difficulty: "Trail 2",
      language: "js",
      runtime: "82 ms",
      dateKey: "2026-10-23",
      url: `https://github.com/me/Code-Tree/tree/HEAD/trail2/${encodeURIComponent("작은 구슬의 이동")}`,
    });
    expect(logs[1]).toMatchObject({ id: "u__codetree__t-A／B 출력__20261023", title: "A/B 출력" });
    expect(logs[2].platform).toBe("programmers");
  });
});
