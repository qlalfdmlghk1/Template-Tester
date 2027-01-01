import { describe, expect, it } from "vitest";
import { getCoreProgress, getHorizons, getClimb, getMidItems } from "./horizon";
import type { WeekProgressItem } from "./weekProgress";

const item = (done: number, target: number): WeekProgressItem => ({ label: "JS 문법", area: "coding", unit: "개", done, total: 40, target });
const core = (practicedOn: string | null) => ({ isCore: true, isPerCompany: false, practicedOn });
const base = {
  todayKey: "2026-12-29",
  weekItems: [item(10, 20)],
  yesterdayItems: [item(10, 10)],
  pace: { status: "onTrack", title: "계획대로", finishOn: null } as never,
  progress: { percent: 5, targetPercent: 6 } as never,
  answers: [],
  doneIds: [],
};

describe("getHorizons", () => {
  it("오늘 것이 남아 있어도 어제까지 했으면 밀린 것이 아니다", () => {
    expect(getHorizons(base).map(({ status }) => status)).toEqual(["onTrack", "onTrack", "onTrack"]);
  });
  it("어제까지 할 것을 못 했으면 단기만 밀린다", () => {
    const [short, mid] = getHorizons({ ...base, weekItems: [item(4, 20)] });
    expect(short).toMatchObject({ status: "behind", note: "JS 문법 6개가 밀렸어요" });
    expect(mid.status).toBe("onTrack");
  });
  it("중기가 밀리면 장기도 밀린다", () => {
    const [, mid, long] = getHorizons({ ...base, pace: { status: "behind", title: "늦어요", finishOn: null } as never });
    expect([mid.status, long.status]).toEqual(["behind", "behind"]);
  });
  it("날짜가 지난 단계를 체크하지 않으면 밀리고, 체크하면 다음 단계를 센다", () => {
    const late = { ...base, todayKey: "2027-02-25", weekItems: [], yesterdayItems: [] };
    expect(getHorizons(late)[2]).toMatchObject({ status: "behind", note: "지원 시작이 5일 지났어요" });
    expect(getHorizons({ ...late, doneIds: ["apply"] })[2]).toMatchObject({ status: "onTrack", note: "AICE 시험까지 30일" });
  });
  it("모든 단계를 끝내면 100%다", () => {
    expect(getHorizons({ ...base, doneIds: ["apply", "aice", "offer"] })[2]).toMatchObject({ status: "done", percent: 100 });
  });
});

describe("getClimb", () => {
  const progress = { percent: 7, targetPercent: 8, plan: [], js: { done: 0, total: 6 }, coding: { done: 0, total: 50 }, week: [{ dateKey: "2026-12-29", gain: 2, target: 3 }] };
  it("지원 준비는 전체 진도만큼 오른다", () => {
    expect(getClimb({ todayKey: "2026-12-29", progress, doneIds: [], studied: new Set() })).toMatchObject({ index: 0, percent: 7, target: 8, todayGain: 2, daysLeft: 53 });
  });
  it("다음 단계는 날짜가 지난 만큼이 아니라 공부한 날만큼 오른다", () => {
    const climb = getClimb({ todayKey: "2027-02-26", progress, doneIds: ["apply"], studied: new Set(["2027-02-19", "2027-02-20", "2027-02-26"]) });
    expect(climb).toMatchObject({ index: 1, daysLeft: 29 });
    expect(climb.percent).toBeCloseTo((2 / 35) * 100);
    expect(climb.target).toBeCloseTo((7 / 35) * 100);
    expect(climb.todayGain).toBeCloseTo((1 / 35) * 100);
  });
  it("모두 끝내면 꼭대기에 있다", () => {
    expect(getClimb({ todayKey: "2027-06-01", progress, doneIds: ["apply", "aice", "offer"], studied: new Set() })).toMatchObject({ isAllDone: true, index: 2, percent: 100 });
  });
});

describe("면접 핵심과 중기 진도", () => {
  it("평일에는 지난 주말까지, 토요일 둘, 일요일 넷을 목표로 한다", () => {
    const answers = Array.from({ length: 15 }, () => core(null));
    expect(["2026-12-31", "2027-01-02", "2027-01-03", "2027-01-04", "2027-02-19"].map((day) => getCoreProgress(answers, day)?.target)).toEqual([0, 2, 4, 4, 15]);
  });
  it("회사별 질문은 세지 않는다", () => {
    expect(getCoreProgress([{ ...core(null), isPerCompany: true }], "2026-12-29")).toBeNull();
  });
  it("시험이 지나면 AICE 칸을 뺀다", () => {
    const source = { js: null, jsTarget: 0, coding: { done: 0, total: 50, target: 0 }, answers: [] };
    expect(getMidItems({ ...source, todayKey: "2026-12-29" }).at(-1)).toMatchObject({ label: "AICE 시험", center: "D-88" });
    expect(getMidItems({ ...source, todayKey: "2027-03-28" }).map(({ label }) => label)).toEqual(["코드트리"]);
  });
});
