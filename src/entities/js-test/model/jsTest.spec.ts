import { describe, expect, it } from "vitest";
import { createJsTest, finishJsRun, getJsStage, getStagesLeft, getVariant, getWeakIds, openWarmup, pickWarmupIds, startRetest, submitJsAnswer } from "./jsTest";
import type { JsRunKind } from "./jsTest";
import type { JsTest } from "./js-test.type";

const IDS = ["a", "b", "c", "d", "e", "f", "g"];
const DAY = "2026-12-28";
const answer = (state: JsTest, kind: JsRunKind, wrongIds: string[], dateKey = DAY) =>
  finishJsRun(state[kind]!.ids.reduce((prev, id) => submitJsAnswer(prev, kind, id, "답", { isCorrect: !wrongIds.includes(id), message: "" }, dateKey), state), kind, dateKey);

describe("JS 문법 점검", () => {
  it("진단, 약점 노트, 재시험, 끝 순서로 나아간다", () => {
    expect(getJsStage(null)).toBe("test");
    expect(getStagesLeft("note")).toEqual(["note", "retest"]);
    const tested = answer({ ...createJsTest(IDS), flags: ["c"] }, "test", ["a"]);
    expect(getWeakIds(tested)).toEqual(["a", "c"]);
    expect(getJsStage(tested)).toBe("note");
    expect(getJsStage({ ...tested, passedNotes: ["a", "c"] })).toBe("retest");
    const retest = startRetest(tested);
    expect(retest.retest).toMatchObject({ ids: ["a", "c"], variants: { a: "b", c: "b" } });
    const done = answer(retest, "retest", ["a"]);
    expect(getJsStage(done)).toBe("done");
    expect(done.history).toEqual([{ dateKey: DAY, kind: "test", correct: 6, total: 7 }, { dateKey: DAY, kind: "retest", correct: 1, total: 2 }]);
    const again = startRetest(done);
    expect(again.retest!.ids).toEqual(["a"]);
    expect(getJsStage(again)).toBe("done");
  });
  it("다 풀기 전에는 끝나지 않고, 한 번 낸 답은 바뀌지 않는다", () => {
    const first = submitJsAnswer(createJsTest(IDS), "test", "a", "답", { isCorrect: false, message: "" }, DAY);
    expect(finishJsRun(first, "test", DAY)).toBe(first);
    expect(submitJsAnswer(first, "test", "a", "새 답", { isCorrect: true, message: "" }, DAY)).toBe(first);
  });
  it("전부 맞히면 외울 것도 재시험도 없다", () => {
    expect(getJsStage(answer(createJsTest(IDS), "test", []))).toBe("done");
  });
  it("몸풀기는 틀렸거나 헷갈린 것부터 나오고, 맞힌 것은 뜸하게 나온다", () => {
    const tested = answer({ ...createJsTest(IDS), flags: ["f"] }, "test", ["d"]);
    expect(pickWarmupIds(tested, IDS, "2026-12-29").slice(0, 2)).toEqual(["d", "f"]);
    const opened = openWarmup(tested, IDS, "2026-12-29");
    expect(getVariant(opened.warmup!, "d")).toBe("b");
    expect(opened.warmup!.ids).toHaveLength(5);
    expect(openWarmup(opened, IDS, "2026-12-29")).toBe(opened);
    const next = answer(opened, "warmup", ["d"], "2026-12-29");
    expect(pickWarmupIds(next, IDS, "2026-12-30")[0]).toBe("d");
    // 맞힌 f는 사흘 뒤에야 다시 볼 때가 된다
    expect(pickWarmupIds(next, IDS, "2026-12-30")[1]).not.toBe("f");
  });
  it("다시 진단하면 다른 문제로 내고 기록은 남긴다", () => {
    const tested = answer(createJsTest(IDS), "test", ["a"]);
    const again = createJsTest(IDS, tested);
    expect(getVariant(again.test, "a")).toBe("b");
    expect(again.history).toHaveLength(1);
    expect(getJsStage(again)).toBe("test");
  });
});
