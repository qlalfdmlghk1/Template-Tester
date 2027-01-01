import { describe, expect, it } from "vitest";
import { addJsAnswer, finishAdded, getRetestLeftIds, getRetested, getTopicFocusIds, getUnsolvedIds, startTopicFocus, answerFocus, createJsTest, createVariant, getCheckIds, getFocusDoneCount, getFocusIds, startFocus, toggleHard, finishJsRun, getJsStage, getNoteDays, getStudySteps, getVariant, getWeakIds, openWarmup, passNote, pickWarmupIds, startRetest, submitJsAnswer } from "./jsTest";
import { JS_IDS, JS_ITEMS } from "./items";
import { getTopicOf } from "./topics";
import type { JsRunKind } from "./jsTest";
import type { JsTest } from "./js-test.type";

const IDS = ["a", "b", "c", "d", "e", "f", "g"];
const DAY = "2026-12-28";
/** 진단을 마친 뒤에 더한 문법 */
const NEW_IDS = ["ou7", "ou8", "lo7", "lo8", "ar7", "se2", "so6", "st10"];
const OLD_IDS = JS_IDS.filter((id) => !NEW_IDS.includes(id));
const answer = (state: JsTest, kind: JsRunKind, wrongIds: string[], dateKey = DAY) =>
  finishJsRun(state[kind]!.ids.reduce((prev, id) => submitJsAnswer(prev, kind, id, "답", { isCorrect: !wrongIds.includes(id), message: "" }, dateKey), state), kind, dateKey);

describe("JS 문법 점검", () => {
  it("진단, 약점 노트, 재시험, 끝 순서로 나아간다", () => {
    expect(getJsStage(null)).toBe("test");
    expect(getStudySteps(null).map(({ stage }) => stage)).toEqual(["test", "note", "retest"]);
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

describe("외울 것 나누기", () => {
  const start = createJsTest(OLD_IDS);
  const right = ["lo3", "ar1", "ar2", "ar3", "ar5", "ar6", "me2", "so1", "st9"];
  const tested = answer(start, "test", OLD_IDS.filter((id) => !right.includes(id)));
  const details = (state: JsTest) => getStudySteps(state).map(({ detail }) => detail);

  it("약점 48개를 주제 순서대로 나흘에 나누고, 다음 날 재시험을 본다", () => {
    expect(getNoteDays(tested).map((ids) => ids.length)).toEqual([17, 12, 8, 11]);
    expect(details(tested)).toEqual(["1일차 입력, 출력·숫자, 조건·반복·함수 17개", "2일차 배열 기본, 배열 메서드, 정렬 12개", "3일차 문자열 8개", "4일차 2차원·객체 11개", "48문제"]);
  });
  it("외운 만큼 줄고, 조금 남으면 다음 날 것과 합친다", () => {
    const [first] = getNoteDays(tested);
    expect(details({ ...tested, passedNotes: first.slice(0, 6) })[0]).toBe("1일차 출력·숫자, 조건·반복·함수 11개");
    expect(details({ ...tested, passedNotes: first.slice(0, 15) })[0]).toBe("1, 2일차 조건·반복·함수, 배열 기본, 배열 메서드, 정렬 14개");
    expect(getNoteDays({ ...tested, passedNotes: first })).toEqual(getNoteDays(tested));
    expect(getStudySteps({ ...tested, passedNotes: getWeakIds(tested) })).toEqual([{ stage: "retest", detail: "48문제" }]);
  });
  it("번호만으로 안 주제가 문제에 적힌 주제와 같다", () => {
    JS_ITEMS.forEach(({ id, topic }) => expect(getTopicOf(id)).toBe(topic));
  });
});

describe("하루치 기록", () => {
  const weak = JS_IDS.filter((id) => ["in", "ou", "lo", "st"].includes(id.slice(0, 2)));
  const tested = answer(createJsTest(JS_IDS), "test", weak);
  const [first, second] = getNoteDays(tested);
  const passAll = (state: JsTest, ids: string[], dateKey: string) => ids.reduce((prev, id) => passNote(prev, id, dateKey), state);
  const notes = (state: JsTest) => state.log!.filter(({ stage }) => stage === "note");

  it("진단과 재시험을 마친 날을 남긴다", () => {
    expect(tested.log).toEqual([{ dateKey: DAY, stage: "test", detail: "65문제" }]);
    expect(answer(startRetest(tested), "retest", []).log!.at(-1)).toEqual({ dateKey: DAY, stage: "retest", detail: `${weak.length}문제` });
  });
  it("하루에 외울 묶음을 다 외워야 남기고, 예전 기록에 log가 없어도 된다", () => {
    const almost = passAll({ ...tested, log: undefined }, first.slice(1), "2026-12-29");
    expect(almost.log).toBeUndefined();
    expect(passNote(almost, first[0], "2026-12-29").log).toEqual([{ dateKey: "2026-12-29", stage: "note", detail: getStudySteps(tested)[0].detail!.replace("1일차 ", "") }]);
  });
  it("전날 남긴 몇 개만 외운 날은 아직 다 한 게 아니다", () => {
    const left = passAll(tested, first.slice(2), "2026-12-29");
    const caught = passAll(left, first.slice(0, 2), "2026-12-30");
    expect(notes(caught)).toEqual([]);
    expect(notes(passAll(caught, second, "2026-12-30"))).toHaveLength(1);
  });
});

describe("나중에 다시 보기 표시", () => {
  const tested = answer(createJsTest(IDS), "test", ["a", "b"]);

  it("켜고 끌 수 있고, 한 번만 틀렸어도 집중 훈련에 먼저 나온다", () => {
    const marked = toggleHard(tested, "b");
    expect(getFocusIds(marked)).toEqual(["b"]);
    const twice = answer(startRetest(marked), "retest", ["a"]);
    expect(getFocusIds(twice)).toEqual(["b", "a"]);
    expect(toggleHard(marked, "b").hardIds).toEqual([]);
  });
  it("훈련한 날에는 빠지고, 다음 날 맞히면 표시가 꺼진다", () => {
    const passed = [1, 2, 3, 4, 5].reduce((state) => answerFocus(state, true, DAY), startFocus(toggleHard(tested, "b"), "b"));
    expect(getFocusIds(passed)).toEqual([]);
    expect(passed.hardIds).toEqual(["b"]);
    const opened = openWarmup(passed, IDS, "2026-12-29");
    expect(answer(opened, "warmup", [], "2026-12-29").hardIds).toEqual([]);
    expect(getFocusIds(answer(opened, "warmup", ["b"], "2026-12-29"))).toEqual(["b"]);
  });
  it("새로 진단해도 표시는 남는다", () => {
    expect(createJsTest(IDS, toggleHard(tested, "b")).hardIds).toEqual(["b"]);
  });
});

describe("진단을 마친 뒤에 더한 문제", () => {
  const right = ["lo3", "ar1", "ar2", "ar3", "ar5", "ar6", "me2", "so1", "st9"];
  const old = toggleHard(passNote(answer({ ...createJsTest(OLD_IDS), flags: ["ar1"] }, "test", OLD_IDS.filter((id) => !right.includes(id))), "in1", DAY), "in2");
  const add = (state: JsTest, ids: string[], wrongIds: string[]) => ids.reduce((prev, id) => addJsAnswer(prev, id, "답", { isCorrect: !wrongIds.includes(id), message: "" }, "2027-01-01"), state);
  const added = add(old, NEW_IDS, ["ou7", "lo7", "st10"]);

  it("먼저 푼 답과 외운 것, 별표, 점수는 그대로다", () => {
    expect(getUnsolvedIds(old, JS_IDS)).toEqual(JS_IDS.filter((id) => NEW_IDS.includes(id)));
    expect(getUnsolvedIds(added, JS_IDS)).toEqual([]);
    OLD_IDS.forEach((id) => {
      expect(added.test.results[id]).toBe(old.test.results[id]);
      expect(added.test.answers[id]).toBe(old.test.answers[id]);
      expect(added.stats[id]).toBe(old.stats[id]);
    });
    const kept = ({ flags, passedNotes, passedOn, hardIds, history, log, retest }: JsTest) => ({ flags, passedNotes, passedOn, hardIds, history, log, retest });
    expect(kept(added)).toEqual(kept(old));
    expect(addJsAnswer(added, "in1", "새 답", { isCorrect: true, message: "" }, DAY)).toBe(added);
  });
  it("틀리면 그 유형을 외우는 날에 붙고, 다른 날짜는 밀리지 않는다", () => {
    const [before, after] = [getNoteDays(old), getNoteDays(added)];
    expect(after.map((ids, day) => ids.filter((id) => !before[day].includes(id)))).toEqual([["ou7", "lo7"], [], ["st10"], []]);
    before.forEach((ids, day) => expect(after[day]).toEqual(expect.arrayContaining(ids)));
  });
  it("약점이 없던 유형이면 앞 유형의 날에 붙고, 약점이 아예 없었으면 새로 나눈다", () => {
    const few = answer(createJsTest(OLD_IDS), "test", ["in1", "st1"]);
    expect(getNoteDays(add(few, NEW_IDS, ["se2"]))).toEqual([["in1", "se2", "st1"]]);
    expect(getNoteDays(add(answer(createJsTest(OLD_IDS), "test", []), NEW_IDS, ["se2"]))).toEqual([["se2"]]);
  });
  it("맞혔어도 헷갈렸으면 자주 다시 본다", () => {
    const flagged = { ...added, flags: [...added.flags, "ou8"] };
    expect(finishAdded(flagged, NEW_IDS).stats.ou8.streak).toBe(0);
    expect(finishAdded(added, NEW_IDS)).toBe(added);
  });
  it("재시험을 마친 뒤에 틀리면 다음 재시험에 나온다", () => {
    const done = answer(startRetest(answer(createJsTest(OLD_IDS), "test", ["in1", "in2"])), "retest", ["in1"]);
    const later = add(done, NEW_IDS, ["se2"]);
    expect(getRetestLeftIds(later)).toEqual(["in1", "se2"]);
    expect(startRetest(later).retest!.ids).toEqual(["in1", "se2"]);
  });
});

describe("문제마다 최근 재시험", () => {
  const done = answer(startRetest(answer(createJsTest(IDS), "test", ["a", "b", "c"])), "retest", ["a", "b"]);
  const twice = answer(startRetest(done), "retest", ["b"]);

  it("다시 보면 최근 것으로 바뀌고, 앞에서 맞힌 것은 남는다", () => {
    expect(getRetested(done)).toEqual({ a: false, b: false, c: true });
    expect(getRetested(startRetest(done))).toEqual({ a: false, b: false, c: true });
    expect(getRetested(twice)).toEqual({ a: true, b: false, c: true });
  });
  it("따로 남기기 전의 기록에서도 앞에서 맞힌 것을 안다", () => {
    expect(getRetested({ ...twice, retested: undefined })).toEqual({ a: true, b: false, c: true });
  });
});

describe("유형 집중 훈련", () => {
  const tested = answer(createJsTest(OLD_IDS), "test", ["so1", "so2", "so3", "me1"]);
  const pass = (state: JsTest) => [1, 2, 3, 4, 5].reduce((prev) => answerFocus(prev, true, DAY), state);
  const SORT = 5;

  it("그 유형에서 아직 못 맞힌 것만 고르고, 없으면 모두 복습한다", () => {
    expect(getTopicFocusIds(tested, OLD_IDS, SORT)).toEqual({ ids: ["so1", "so2", "so3"], isReview: false });
    const clean = answer(createJsTest(OLD_IDS), "test", []);
    expect(getTopicFocusIds(clean, OLD_IDS, SORT)).toMatchObject({ ids: expect.arrayContaining(["so1", "so5"]), isReview: true });
  });
  it("하나를 마치면 다음 문법으로 넘어가고, 다 마치면 끝난다", () => {
    const start = startTopicFocus(tested, ["so1", "so2"]);
    expect(start.focus).toMatchObject({ id: "so1", phase: "copy", queue: ["so1", "so2"] });
    const next = pass(start);
    expect(next.focus).toMatchObject({ id: "so2", phase: "copy", streak: 0, queue: ["so1", "so2"] });
    expect(pass(next).focus).toBeNull();
    expect(getFocusDoneCount(pass(next), DAY)).toBe(2);
  });
  it("중간에 그만두면 마친 것은 빼고 이어서 한다", () => {
    const stopped = { ...pass(startTopicFocus(tested, ["so1", "so2", "so3"])), focus: null };
    expect(getTopicFocusIds(stopped, OLD_IDS, SORT).ids).toEqual(["so2", "so3"]);
  });
  it("하나만 훈련하면 이어지지 않는다", () => {
    expect(pass(startFocus(tested, "so1")).focus).toBeNull();
  });
});
