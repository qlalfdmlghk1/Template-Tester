import { describe, expect, it } from "vitest";
import { createStudyDay } from "@/entities/study-day/model/study-day.type";
import type { StudyStep } from "@/entities/study-day/model/study-day.type";
import { checkSteps, getDayActivity, getDoneTasks } from "./activity";
import { EMPTY_AICE, writeCard } from "@/entities/aice/model/aiceStudy";
import { AICE_IDS } from "@/entities/aice/model/items";
import { JS_IDS } from "@/entities/js-test/model/items";
import { createJsTest, getNoteDays, getStudySteps, passNote, submitJsAnswer, finishJsRun } from "@/entities/js-test/model/jsTest";
import { createPastSession, getNextJsBlock } from "./routine";

const DAY = "2027-01-02";
const base = { dateKey: DAY, solvedUrls: new Set<string>(), jsTest: null, answers: [], day: undefined, csDueCount: 0, aice: null };
const steps: StudyStep[] = [
  { label: "JS 문법 재시험: 47문제", minutes: 60, path: "/js-test" },
  { label: "면접 대비: 내 답변 2개 연습하기", minutes: 40, path: "/interview" },
  { label: "면접 답변 보고 다듬기", minutes: 10, path: "/interview" },
  { label: "CS 필기 공부하기", minutes: 60, path: "/theory/review" },
  { label: "AICE 코드 외우기", minutes: 30, path: null },
];
const getChecked = (activity: ReturnType<typeof getDayActivity>) => checkSteps(steps, activity).map(({ isDone }) => Boolean(isDone));

describe("앱에 남은 기록으로 아는 공부", () => {
  it("아무것도 안 했으면 체크하지 않는다", () => {
    expect(getChecked(getDayActivity(base))).toEqual([false, false, false, false, false]);
  });
  it("면접은 정한 수만큼 연습해야 체크하고, 읽은 것은 따로 본다", () => {
    const answer = { practicedOn: DAY, reviewedOn: null };
    expect(getChecked(getDayActivity({ ...base, answers: [answer] }))[1]).toBe(false);
    expect(getChecked(getDayActivity({ ...base, answers: [answer, answer] })).slice(1, 3)).toEqual([true, false]);
    expect(getChecked(getDayActivity({ ...base, answers: [{ practicedOn: null, reviewedOn: DAY }] })).slice(1, 3)).toEqual([false, true]);
  });
  it("미리 하는 JS 문법은 오늘 한 기록이 아니라 그 묶음을 다 외워야 체크한다", () => {
    const wrong = { isCorrect: false, message: "" };
    const tested = finishJsRun(JS_IDS.reduce((state, id) => submitJsAnswer(state, "test", id, "답", wrong, DAY), createJsTest(JS_IDS)), "test", DAY);
    const pass = (state: typeof tested, day: number) => getNoteDays(tested)[day].reduce((prev, id) => passNote(prev, id, DAY), state);
    const first = pass(tested, 0);
    const block = getNextJsBlock(getStudySteps(first)[0]);
    expect(block.title).toBe("JS 문법 2일차 외우기");
    expect(getDayActivity({ ...base, jsTest: first }).jsLog).toBeDefined();
    expect(checkSteps(block.steps, getDayActivity({ ...base, jsTest: first }))[0].isDone).toBeFalsy();
    expect(checkSteps(block.steps, getDayActivity({ ...base, jsTest: pass(first, 1) }))[0].isDone).toBe(true);
  });
  it("밀린 AICE와 오늘 AICE가 함께 있으면 쓴 코드 수를 나눠 센다", () => {
    const write = (ids: string[]) => ids.reduce((state, id) => writeCard(state, id, DAY), EMPTY_AICE);
    const both: StudyStep[] = [
      { label: "AICE 모델링 연습하기", minutes: 30, path: "/aice", from: "2027-01-01" },
      { label: "AICE 코드 외우기: 학습 데이터 나누기 3개", minutes: 30, path: "/aice" },
    ];
    const check = (count: number) => checkSteps(both, getDayActivity({ ...base, aice: write(AICE_IDS.slice(0, count)) })).map(({ isDone }) => Boolean(isDone));
    expect([check(2), check(3), check(6)]).toEqual([[false, false], [true, false], [true, true]]);
  });
  it("CS 오답은 남은 것이 없을 때 체크한다", () => {
    const day = { csReviewed: 3 };
    expect(getChecked(getDayActivity({ ...base, day, csDueCount: 2 }))[3]).toBe(false);
    expect(getChecked(getDayActivity({ ...base, day }))[3]).toBe(true);
  });
  it("시작을 누르지 않은 공부를 날마다 모으고, 직접 시작한 JS 문법은 두 번 적지 않는다", () => {
    const days = [
      { ...createStudyDay("2026-12-28"), todos: [{ id: "1", text: "복습", done: true }, { id: "2", text: "안 한 것", done: false }] },
      { ...createStudyDay("2026-12-30"), sessions: [createPastSession("2026-12-30", { kind: "light", label: "틀린 JS 문법 외우기" })] },
    ];
    const jsLog = [{ dateKey: "2026-12-29", stage: "note" as const, detail: "입력 6개" }, { dateKey: "2026-12-30", stage: "note" as const }];
    const tasks = getDoneTasks({ jsLog, solves: [], answers: [{ practicedOn: DAY }, { practicedOn: DAY }], days });
    expect(tasks.get("2026-12-28")).toEqual([{ area: null, tag: "할 일", label: "복습", minutes: null }]);
    expect(tasks.get("2026-12-29")![0]).toMatchObject({ label: "틀린 JS 문법 외우기", detail: "입력 6개" });
    expect(tasks.has("2026-12-30")).toBe(false);
    const more = [{ ...createStudyDay("2026-12-30"), sessions: [createPastSession("2026-12-30", { kind: "light", label: "JS 문법 3일차 외우기" })] }];
    expect(getDoneTasks({ jsLog, solves: [], answers: [], days: more }).get("2026-12-30")).toHaveLength(1);
    expect(tasks.get(DAY)![0].label).toBe("면접 답변 2개 연습");
  });
});
