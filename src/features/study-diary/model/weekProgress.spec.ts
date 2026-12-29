import { describe, expect, it } from "vitest";
import { getWeek } from "@/shared/lib/date";
import { JS_IDS } from "@/entities/js-test/model/items";
import { createJsTest, finishJsRun, getNoteDays, getWeakIds, passNote, startRetest, submitJsAnswer } from "@/entities/js-test/model/jsTest";
import type { JsRunKind } from "@/entities/js-test/model/jsTest";
import type { JsTest } from "@/entities/js-test/model/js-test.type";
import { getWeekProgress } from "./weekProgress";

const week = getWeek("2026-12-29");
const right = ["lo3", "ar1", "ar2", "ar3", "ar5", "ar6", "me2", "so1", "st9"];
const run = (state: JsTest, kind: JsRunKind, correct: string[], dateKey: string) =>
  finishJsRun(state[kind]!.ids.reduce((prev, id) => submitJsAnswer(prev, kind, id, "답", { isCorrect: correct.includes(id), message: "" }, dateKey), state), kind, dateKey);
const tested = run(createJsTest(JS_IDS), "test", right, "2026-12-28");
const answers = Array.from({ length: 6 }, () => ({ practicedOn: null as string | null }));
const base = { week, todayKey: "2026-12-29", jsTest: tested as JsTest | null, progressDates: [] as string[], answers, review: { reviewed: 1, total: 4 } };
const brief = (source: typeof base) => getWeekProgress(source).map(({ label, done, total, target }) => [label, done, total, target]);

describe("이번 주 진도", () => {
  it("오늘까지 외울 수를 날마다 나눈 묶음으로 안다", () => {
    expect(brief(base)).toEqual([["틀린 JS 문법 외우기", 0, 47, 17], ["이동할 때 면접 질문 보기", 1, 4, 2], ["면접 답변 연습 (주말)", 0, 4, 0]]);
    const passed = getNoteDays(tested)[0].reduce((state, id) => passNote(state, id, "2026-12-29"), tested);
    expect(brief({ ...base, jsTest: passed, todayKey: "2026-12-30" })[0]).toEqual(["틀린 JS 문법 외우기", 17, 47, 29]);
  });
  it("다 외우면 재시험을, 마치면 그 주까지만 다 한 것으로 보여준다", () => {
    const passed = getWeakIds(tested).reduce((state, id) => passNote(state, id, "2027-01-01"), tested);
    expect(brief({ ...base, jsTest: passed, todayKey: "2027-01-02" })[0]).toEqual(["JS 문법 재시험", 0, 47, 47]);
    const done = run(startRetest(passed), "retest", JS_IDS, "2027-01-02");
    expect(brief({ ...base, jsTest: done, todayKey: "2027-01-03" })[0]).toEqual(["틀린 JS 문법", 47, 47, 47]);
    const next = getWeek("2027-01-05");
    const items = brief({ ...base, week: next, todayKey: "2027-01-05", jsTest: done, progressDates: ["2027-01-02", "2027-01-04"] });
    expect(items[0][0]).toBe("코드트리");
    expect(items[0][1]).toBe(1);
    expect(items[0][2]).toBeGreaterThan(items[0][3] as number);
  });
  it("주말 연습은 토요일부터 할 것으로 친다", () => {
    const practiced = [{ practicedOn: "2027-01-02" }, ...answers];
    expect(brief({ ...base, todayKey: "2027-01-02", answers: practiced }).at(-1)).toEqual(["면접 답변 연습 (주말)", 1, 4, 2]);
    expect(brief({ ...base, todayKey: "2027-01-03", answers: practiced }).at(-1)).toEqual(["면접 답변 연습 (주말)", 1, 4, 4]);
  });
});
