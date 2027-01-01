import { describe, expect, it } from "vitest";
import { getCoreProgress, getClimb, getMidItems } from "./horizon";

const core = (practicedOn: string | null) => ({ isCore: true, isPerCompany: false, practicedOn });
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
    const source = { js: null, jsTarget: 0, coding: { done: 0, total: 50, target: 0 }, answers: [], aice: { done: 0, total: 38 } };
    expect(getMidItems({ ...source, todayKey: "2026-12-29" }).at(-1)).toMatchObject({ label: "AICE 시험", center: "D-88" });
    expect(getMidItems({ ...source, todayKey: "2027-03-28" }).map(({ label }) => label)).toEqual(["코드트리"]);
  });
});
