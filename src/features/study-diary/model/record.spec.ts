import { describe, it, expect } from "vitest";
import { createStudyDay } from "@/entities/study-day/model/study-day.type";
import type { StudyDay } from "@/entities/study-day/model/study-day.type";
import { getDailyCounts, getWeeklyResults, getYearStart } from "./record";

const day = (dateKey: string, patch: Partial<StudyDay>) => ({ ...createStudyDay(dateKey), ...patch });

describe("합친 기록", () => {
  it("공부 종류를 더하고, CS 복습은 몇 문제든 하나로 센다", () => {
    const todos = [{ id: "1", text: "a", done: true }, { id: "2", text: "b", done: false }];
    const counts = getDailyCounts(["2026-12-21", "2026-12-21"], [], [day("2026-12-21", { csReviewed: 9, todos }), day("2026-12-22", { memo: "x" })], 0);
    expect([...counts]).toEqual([["2026-12-21", 4]]);
  });
  it("1년 잔디는 월요일에 시작한다", () => {
    expect(getYearStart("2026-12-25")).toBe("2025-12-22");
  });
  it("기록을 시작한 주부터 보여주고, 낮춘 목표를 채워도 달성으로 본다", () => {
    const studied = new Set(["2026-12-16", "2026-12-21", "2026-12-22", "2026-12-23"]);
    const off = [day("2026-12-24", { availability: "off" }), day("2026-12-25", { availability: "off" })];
    const result = getWeeklyResults(new Map(off.map((item) => [item.dateKey, item])), studied, "2026-12-25");
    expect(result).toEqual([
      { label: "12/14", filled: 1, goal: 5, isReached: false },
      { label: "12/21", filled: 3, goal: 3, isReached: true },
    ]);
  });
});
