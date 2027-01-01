import { describe, expect, it } from "vitest";
import { getWeek } from "@/shared/lib/date";
import { JS_IDS } from "@/entities/js-test/model/items";
import { createJsTest, finishJsRun, getNoteDays, getWeakIds, passNote, startRetest, submitJsAnswer } from "@/entities/js-test/model/jsTest";
import type { JsRunKind } from "@/entities/js-test/model/jsTest";
import type { JsTest } from "@/entities/js-test/model/js-test.type";
import { formatPercent, getDailyProgress } from "./dailyProgress";

const week = getWeek("2026-12-29");
const problems = [{ url: "a", minutes: 40 }, { url: "b", minutes: 100 }];
// 전체 500분
const get = (jsTest: JsTest | null, patch: Partial<Parameters<typeof getDailyProgress>[0]> = {}) => getDailyProgress({ week, todayKey: "2026-12-29", jsTest, solved: [], problems, ...patch });
const gains = (progress: ReturnType<typeof get>) => progress.week.map(({ gain }) => Math.round(gain * 10) / 10);
const submit = (state: JsTest, kind: JsRunKind, wrongCount: number, dateKey: string, count = state[kind]!.ids.length) =>
  state[kind]!.ids.slice(0, count).reduce((prev, id, index) => submitJsAnswer(prev, kind, id, "답", { isCorrect: index >= wrongCount, message: "" }, dateKey), state);
const tested = finishJsRun(submit(createJsTest(JS_IDS), "test", 48, "2026-12-28"), "test", "2026-12-28");
const pass = (state: JsTest, count: number, dateKey: string) => getWeakIds(state).slice(0, count).reduce((prev, id) => passNote(prev, id, dateKey), state);

describe("날마다 늘어난 진도", () => {
  it("아무것도 안 했으면 0이고, 계획한 만큼은 보인다", () => {
    const progress = get(null);
    expect(progress.percent).toBe(0);
    expect(progress.week[1].target).toBeCloseTo(12);
    expect(progress.targetPercent).toBeCloseTo(24);
  });
  it("진단을 마치면 그날 외울 개수만큼 계획한다", () => {
    const [first] = getNoteDays(tested);
    expect(get(tested).week[1].target).toBeCloseTo((first.length / 48) * 48);
  });
  it("외울 때마다 그날 진도가 는다", () => {
    expect(gains(get(tested))).toEqual([12, 0, 0, 0, 0, 0, 0]);
    const progress = get(pass(tested, 12, "2026-12-29"));
    expect(gains(progress)).toEqual([12, 12, 0, 0, 0, 0, 0]);
    expect(progress.percent).toBeCloseTo(24);
  });
  it("푼 날을 모르는 진단과 외운 것은 계획한 날로 둔다", () => {
    const old: JsTest = { ...pass(tested, 12, "2026-12-30"), log: [], passedOn: undefined };
    expect(gains(get(old)).slice(0, 3)).toEqual([12, 12, 0]);
  });
  it("JS는 며칠 치, 코드트리는 몇 문제인지도 센다", () => {
    const progress = get(pass(tested, 24, "2026-12-29"), { solved: [{ url: "a", dateKey: "2026-12-30" }, { url: "계획에 없는 문제", dateKey: "2026-12-30" }] });
    expect(progress.js.done).toBeCloseTo(3);
    expect(progress.js.total).toBe(6);
    expect(progress.coding).toEqual({ done: 1, total: 2 });
  });
  it("재시험은 푼 만큼 늘고, 다 마친 뒤 새로 진단해도 줄지 않는다", () => {
    const ready = startRetest(pass(tested, 48, "2026-12-29"));
    expect(gains(get(submit(ready, "retest", 0, "2027-01-02", 24)))).toEqual([12, 48, 0, 0, 0, 6, 0]);
    const done = finishJsRun(submit(ready, "retest", 0, "2027-01-02"), "retest", "2027-01-02");
    expect(get(done).percent).toBeCloseTo(72);
    expect(get(createJsTest(JS_IDS, done)).percent).toBeCloseTo(72);
  });
  it("오래 걸리는 문제일수록 많이 늘고, 문제를 빼면 남은 것의 몫이 커진다", () => {
    const solved = [{ url: "a", dateKey: "2026-12-29" }, { url: "b", dateKey: "2026-12-30" }];
    expect(gains(get(null, { solved })).slice(1, 3)).toEqual([8, 20]);
    expect(get(null, { solved: solved.slice(0, 1), problems: problems.slice(0, 1) }).percent).toBeCloseTo(10);
  });
  it("소수 첫째 자리까지만 적는다", () => expect([6.25, 6, 0.04].map(formatPercent)).toEqual(["6.3", "6", "0"]));
});
