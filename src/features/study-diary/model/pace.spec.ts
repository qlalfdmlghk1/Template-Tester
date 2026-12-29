import { describe, expect, it } from "vitest";
import { createStudyDay } from "@/entities/study-day/model/study-day.type";
import { getAttendance, getPace, getPacePoints, getPlannedStudy } from "./pace";
import { ORIGINAL_SCHEDULE } from "./routine";

const FINISH = ORIGINAL_SCHEDULE.finishOn!;
const attendance = { planned: 2, done: 2 };
const make = (patch: { js?: object; coding?: object; attendance?: typeof attendance; todayKey?: string } = {}) =>
  getPace({
    todayKey: patch.todayKey ?? "2026-12-29",
    js: { isDone: false, expectedEnd: "2027-01-02", ...patch.js },
    coding: { startOn: "2027-01-04", finishOn: FINISH, lead: 0, ...patch.coding },
    attendance: patch.attendance ?? attendance,
  });

describe("계획과 비교", () => {
  it("JS 문법을 하는 동안에는 재시험 날로, 그 뒤에는 코드트리 문제 수로 견준다", () => {
    expect(make()).toMatchObject({ status: "onTrack", title: "계획대로 가고 있어요", lateDays: 4 });
    expect(make({ js: { expectedEnd: "2027-01-04" } })).toMatchObject({ status: "behind", title: "JS 문법이 1월 4일로 밀렸어요" });
    const js = { isDone: true, lastOn: "2027-01-02" };
    expect(make({ js, coding: { lead: -3 } })).toMatchObject({ status: "behind", title: "코드트리가 3문제 밀렸어요" });
    expect(make({ js, coding: { lead: 2 } }).status).toBe("ahead");
    expect(make({ js, coding: { finishOn: null, lastOn: "2027-02-10" } })).toMatchObject({ status: "done", lateDays: -9 });
  });
  it("실제 속도는 닷새가 쌓이고 빠진 날이 있을 때만 말한다", () => {
    const todayKey = "2027-01-10";
    expect(make({ todayKey, attendance: { planned: 4, done: 2 } }).realisticOn).toBeNull();
    expect(make({ todayKey, attendance: { planned: 6, done: 6 } }).realisticOn).toBeNull();
    const slow = make({ todayKey, coding: { finishOn: "2027-02-19" }, attendance: { planned: 10, done: 5 } });
    expect(slow.realisticOn).toBe("2027-03-31");
  });
  it("하기로 한 날만 세고, 오늘은 마쳤을 때만 센다", () => {
    const days = new Map([["2026-12-30", { ...createStudyDay("2026-12-30"), availability: "off" as const }]]);
    expect(getAttendance(days, new Set(["2026-12-28"]), "2026-12-31")).toEqual({ planned: 2, done: 1 });
    expect(getAttendance(days, new Set(["2026-12-28", "2026-12-31"]), "2026-12-31")).toEqual({ planned: 3, done: 2 });
    expect(getAttendance(new Map(), new Set(), "2026-12-28")).toEqual({ planned: 0, done: 0 });
    // 최근 2주만 본다
    expect(getAttendance(new Map(), new Set(["2026-12-28", "2027-01-19"]), "2027-01-20")).toEqual({ planned: 13, done: 1 });
  });
  it("지난 날에 하기로 했던 공부를 안다", () => {
    const fallback = { kind: "new" as const, label: "새 코테 풀기" };
    expect(getPlannedStudy("2026-12-28", fallback).label).toBe("JS 문법 진단하기");
    expect(getPlannedStudy("2027-01-05", fallback)).toBe(fallback);
  });
  it("그래프는 실제가 오늘에서 끝나고 거기서 예상이 이어진다", () => {
    const byDate = new Map([["2027-01-06", [1, 2]], ["2027-01-07", [3]]]);
    const points = getPacePoints({ todayKey: "2027-01-05", progressDates: ["2027-01-04", "2027-01-05"], byDate });
    const find = (dateKey: string) => points.find((point) => point.dateKey === dateKey)!;
    expect(points[0]).toMatchObject({ dateKey: "2027-01-04", actual: 1, forecast: null });
    expect(find("2027-01-05")).toMatchObject({ actual: 2, forecast: 2 });
    expect(find("2027-01-07")).toMatchObject({ actual: null, forecast: 5 });
    expect(find("2027-01-08").forecast).toBeNull();
    expect(points.at(-1)).toMatchObject({ dateKey: FINISH, plan: 50 });
  });
});
