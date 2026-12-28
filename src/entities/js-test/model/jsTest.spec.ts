import { describe, expect, it } from "vitest";
import { answerFocus, createJsTest, createVariant, getCheckIds, getFocusDoneCount, getFocusIds, startFocus, finishJsRun, getJsStage, getStagesLeft, getVariant, getWeakIds, openWarmup, pickWarmupIds, startRetest, submitJsAnswer } from "./jsTest";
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
    expect(retest.retest).toMatchObject({ ids: ["a", "c"] });
    expect(getVariant(retest.retest!, "a")).toMatch(/^[0-4]:\d+$/);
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
    expect(getVariant(opened.warmup!, "d")).toMatch(/^[0-4]:\d+$/);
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
  it("새 문제는 지난번과 모양이 다르다", () => {
    expect(createVariant("4:77", 5)).toBe("0:5");
    expect(createVariant("a", 8)).toBe("3:8");
  });
});

describe("집중 훈련", () => {
  const wrongOnce = answer(createJsTest(IDS), "test", ["a", "b"]);
  const wrongTwice = answer(startRetest(wrongOnce), "retest", ["a"]);
  const pass = (state: JsTest, dateKey = DAY) => [1, 2, 3, 4, 5].reduce((prev) => answerFocus(prev, true, dateKey), startFocus(state, "a"));

  it("같은 문법을 두 번 틀리면 시작한다", () => {
    expect(getFocusIds(wrongOnce)).toEqual([]);
    expect(getFocusIds(wrongTwice)).toEqual(["a"]);
  });
  it("따라 쓰고, 안 보고 쓰고, 3번 이어서 맞히면 통과한다", () => {
    let state = startFocus(wrongTwice, "a");
    state = answerFocus(state, false, DAY);
    expect(state.focus!.phase).toBe("copy");
    state = answerFocus(answerFocus(state, true, DAY), true, DAY);
    expect(state.focus).toMatchObject({ phase: "solve", streak: 0 });
    const before = state.focus!.variant;
    state = answerFocus(answerFocus(state, true, DAY), true, DAY);
    expect(state.focus!.streak).toBe(2);
    expect(state.focus!.variant).not.toBe(before);
    state = answerFocus(state, false, DAY);
    expect(state.focus!.streak).toBe(0);
    state = [1, 2, 3].reduce((prev) => answerFocus(prev, true, DAY), state);
    expect(state.focus).toBeNull();
    expect(getFocusIds(state)).toEqual([]);
    expect(getFocusDoneCount(state, DAY)).toBe(1);
    expect(getFocusDoneCount(state, "2026-12-29")).toBe(0);
  });
  it("다음 날 맨 먼저 확인하고, 맞히면 끝나고 틀리면 다시 훈련한다", () => {
    const passed = pass(wrongTwice);
    expect(getCheckIds(passed, DAY)).toEqual([]);
    expect(getCheckIds(passed, "2026-12-29")).toEqual(["a"]);
    const opened = openWarmup(passed, IDS, "2026-12-29");
    expect(opened.warmup!.ids[0]).toBe("a");
    const right = answer(opened, "warmup", [], "2026-12-29");
    expect(right.stats.a).toMatchObject({ streak: 2, misses: 0 });
    expect(getCheckIds(right, "2026-12-30")).toEqual([]);
    expect(getFocusIds(answer(opened, "warmup", ["a"], "2026-12-29"))).toEqual(["a"]);
  });
  it("훈련할 문법이 있는 날에는 몸풀기 대신 확인할 것만 푼다", () => {
    expect(openWarmup(wrongTwice, IDS, "2026-12-29")).toBe(wrongTwice);
    const both = { ...pass(wrongTwice), stats: { ...pass(wrongTwice).stats, b: { streak: 0, seenOn: DAY, variant: "a" as const, misses: 3 } } };
    expect(openWarmup(both, IDS, "2026-12-29").warmup!.ids).toEqual(["a"]);
  });
});
