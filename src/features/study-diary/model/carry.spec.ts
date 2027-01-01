import { describe, expect, it } from "vitest";
import { createStudyDay } from "@/entities/study-day/model/study-day.type";
import type { StudyDay, StudySession, StudyStep } from "@/entities/study-day/model/study-day.type";
import { checkSteps, getDayActivity } from "./activity";
import { countRequired, formatFrom, getCarriedSteps, getCarryKey, markOrigins, pickCarried, sortSteps } from "./carry";
import { JS_PATH, ORIGINAL_SCHEDULE } from "./routine";

const [FRI, SAT, SUN] = ["2027-01-01", "2027-01-02", "2027-01-03"];
const js: StudyStep = { label: "JS 문법 재시험: 42문제", minutes: 60, path: JS_PATH };
const talk: StudyStep = { label: "면접 대비: 내 답변 2개 연습하기", minutes: 40, path: "/interview" };
const aice: StudyStep = { label: "AICE 코드 외우기", minutes: 30, path: null };
const done = (step: StudyStep): StudyStep => ({ ...step, isDone: true });
const day = (dateKey: string, steps: StudyStep[], patch: Partial<StudyDay> = {}): [string, StudyDay] => {
  const session: StudySession = { id: dateKey, kind: "weekend", label: "", target: null, startedAt: 0, endsAt: 1, endedAt: 1, steps, isFill: false, makeupFor: null };
  return [dateKey, { ...createStudyDay(dateKey), sessions: steps.length > 0 ? [session] : [], ...patch }];
};
const carry = (days: [string, StudyDay][], practicedOn: string[] = [], todayKey = SAT, planned: StudyStep[] = []) =>
  getCarriedSteps({ days: new Map(days), todayKey, answers: practicedOn.map((each) => ({ practicedOn: each, reviewedOn: null })), aice: null, getPlannedSteps: () => planned }).map(({ from, label }) => `${from} ${label}`);

describe("밀린 학습", () => {
  it("어제 못 한 것만 넘기고, 차례가 저절로 밀리는 JS 문법은 넘기지 않는다", () => {
    expect(carry([day(FRI, [js, talk, done(aice)])])).toEqual([`${FRI} ${talk.label}`]);
  });
  it("답변을 일부만 연습했으면 남은 수만 넘긴다", () => {
    expect(carry([day(FRI, [talk])], [FRI])).toEqual([`${FRI} 면접 대비: 내 답변 1개 연습하기`]);
    expect(carry([day(FRI, [talk])], [FRI, FRI])).toEqual([]);
  });
  it("다음 날 밀린 것을 했거나 빼면 없어진다", () => {
    const late = { ...aice, from: FRI };
    const friday = day(FRI, [aice]);
    expect(carry([friday, day(SAT, [late])], [], SUN)).toEqual([`${FRI} ${aice.label}`]);
    expect(carry([friday, day(SAT, [done(late), done(aice)])], [], SUN)).toEqual([]);
    expect(carry([friday, day(SAT, [], { droppedSteps: [getCarryKey(late)] })])).toEqual([]);
  });
  it("시작을 누르지 않은 날은 하기로 했던 것에서, 연습한 수를 오래된 것부터 뺀다", () => {
    expect(carry([], [SAT, SAT], SUN, [talk])).toEqual([`${SAT} ${talk.label}`]);
  });
  it("남는 시간에 들어갈 만큼만 고른다", () => {
    expect(pickCarried([talk, aice], 30)).toEqual([aice]);
    expect(pickCarried([talk, aice], 70)).toHaveLength(2);
  });
});

describe("처음 계획과 견준 구분", () => {
  const [[codingDay, [problem]]] = [...ORIGINAL_SCHEDULE.byDate];
  const coding: StudyStep = { label: problem.title, minutes: 20, path: problem.url };
  it("처음 계획한 날을 적는다", () => {
    expect(markOrigins([js, coding, aice], SAT, { stage: "retest" }).map(({ from }) => from)).toEqual([undefined, codingDay, undefined]);
    expect(markOrigins([js], SAT, { stage: "note", detail: "3, 4일차 배열 6개" })[0].from).toBe("2026-12-31");
    expect(markOrigins([js], SAT, { stage: "note", detail: "1, 2일차 정렬 6개", isAdded: true })[0].from).toBeUndefined();
    expect(markOrigins([js], SAT, { stage: "note", detail: "정렬 6개" })[0].from).toBeUndefined();
  });
  it("밀린 것, 오늘 것, 미리 하는 것 순서로 놓고, 미리 하는 것은 꼭 할 것에서 뺀다", () => {
    const steps = sortSteps([{ ...coding, from: codingDay }, done(js), { ...aice, from: FRI }], SAT);
    expect(steps.map(({ label }) => label)).toEqual([aice.label, js.label, coding.label]);
    expect(countRequired(steps, SAT)).toEqual({ done: 1, total: 2 });
  });
  it("가까운 날은 어제와 내일로 읽는다", () => {
    expect([FRI, SUN, "2027-01-04"].map((each) => formatFrom(each, SAT))).toEqual(["어제", "내일", "1월 4일 월요일"]);
  });
  it("밀린 연습과 오늘 연습을 함께 두면 두 개만 연습했을 때 하나만 체크한다", () => {
    const activity = getDayActivity({ dateKey: SAT, solvedUrls: new Set(), jsTest: null, answers: [{ practicedOn: SAT, reviewedOn: null }, { practicedOn: SAT, reviewedOn: null }], day: undefined, csDueCount: 0, aice: null });
    expect(checkSteps([{ ...talk, from: FRI }, talk], activity).map(({ isDone }) => Boolean(isDone))).toEqual([true, false]);
  });
});
