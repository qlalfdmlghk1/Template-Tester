import { describe, expect, it } from "vitest";
import { getWeek } from "@/shared/lib/date";
import { JS_IDS } from "@/entities/js-test/model/items";
import { createJsTest, finishJsRun, getNoteDays, submitJsAnswer } from "@/entities/js-test/model/jsTest";
import type { JsTest } from "@/entities/js-test/model/js-test.type";
import { compareWeek, countCompare } from "./weekCompare";

const [MON, TUE, WED, THU, FRI] = ["2026-12-28", "2026-12-29", "2026-12-30", "2026-12-31", "2027-01-01"];
const week = getWeek(MON);
const wrong = { isCorrect: false, message: "" };
const tested = finishJsRun(JS_IDS.reduce((state, id) => submitJsAnswer(state, "test", id, "답", wrong, MON), createJsTest(JS_IDS)), "test", MON);
const groups = getNoteDays(tested);

/** 외운 날을 날마다 적는다. undefined면 날짜 없이 외운 것이다 */
const pass = (dates: (string | undefined)[], patch: Partial<JsTest> = {}): JsTest => ({
  ...tested,
  passedNotes: dates.flatMap((_, index) => groups[index]),
  passedOn: Object.fromEntries(dates.flatMap((date, index) => (date ? groups[index].map((id) => [id, date]) : []))),
  ...patch,
});
const talk = { label: "면접 대비: 내 답변 2개 연습하기", minutes: 40, path: "/interview" };
const compare = (jsTest: JsTest | null, patch = {}) =>
  compareWeek({ week, todayKey: FRI, isTodayOver: true, jsTest, solved: [], skippedUrls: new Set(), getDaySteps: () => [], ...patch });

describe("계획과 실제", () => {
  it("처음 계획보다 빨리 외운 날을 안다", () => {
    const days = compare(pass([TUE, WED, WED, THU]));
    expect(days[2].done.map(({ label, lead }) => [label, lead])).toEqual([["JS 외우기 2일차", 0], ["JS 외우기 3일차", 1]]);
    expect(days.slice(0, 5).map(({ status }) => status)).toEqual(["onTime", "onTime", "early", "early", "onTime"]);
    expect(countCompare(days)).toEqual({ early: 2, left: 0 });
  });
  it("외운 날을 적기 전이면 앞뒤 기록으로 짐작한다", () => {
    const log = [TUE, WED].map((dateKey) => ({ dateKey, stage: "note" as const }));
    const days = compare(pass([undefined, undefined, undefined, THU], { log }));
    expect(days.map(({ done }) => done.filter(({ label }) => label.startsWith("JS 외우기")).length)).toEqual([0, 1, 2, 1, 0, 0, 0]);
  });
  it("못 한 것은 날이 지나야 남은 것으로 보고, 앞으로 할 것은 예정으로 둔다", () => {
    const getDaySteps = (dateKey: string) => (dateKey === FRI ? [{ step: talk, doneOn: null }] : []);
    const state = pass([TUE, WED, THU, FRI]);
    expect(compare(state, { getDaySteps })[4]).toMatchObject({ status: "left", leftCount: 1 });
    expect(compare(state, { getDaySteps, isTodayOver: false })[4]).toMatchObject({ status: "planned", leftCount: 0 });
    expect(compare(state)[5]).toMatchObject({ status: "planned", planned: [{ label: "JS 재시험" }] });
  });
  it("나중에 더한 문제는 계획에 없던 것으로 따로 센다", () => {
    const added = groups[0].slice(0, 2);
    const state = pass([TUE, WED, WED, THU]);
    const days = compare({ ...state, addedIds: added, passedOn: { ...state.passedOn, ...Object.fromEntries(added.map((id) => [id, FRI])) } });
    expect(days[1].done[0]).toMatchObject({ label: "JS 외우기 1일차", lead: 0 });
    expect(days[4].done).toMatchObject([{ label: "JS 추가 문제 2개", lead: null }]);
  });
  it("점검을 시작하지 않았으면 모두 남은 것이다", () => {
    expect(compare(null)[0]).toMatchObject({ status: "left", planned: [{ label: "JS 진단평가" }] });
  });
});
