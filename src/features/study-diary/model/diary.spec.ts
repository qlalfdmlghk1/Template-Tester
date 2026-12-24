import { describe, it, expect } from "vitest";
import { getExamProgress, getMonthlySolves, getSolveStudyDate, getStudiedDates } from "./diary";
import type { ExamRecord } from "@/entities/exam-note/model/exam-note.type";
import { createStudyDay } from "@/entities/study-day/model/study-day.type";
import type { StudyDay } from "@/entities/study-day/model/study-day.type";

const day = (dateKey: string, patch: Partial<StudyDay> = {}): StudyDay => ({ ...createStudyDay(dateKey), ...patch });
const record = (title: string, correct: number, date: string): ExamRecord => ({
  id: title + date, userId: "u", title, correct, total: 30, durationSec: null, topics: [], takenAt: Date.parse(`${date}T12:00:00+09:00`),
});

describe("공부 다이어리", () => {
  it("메모만 쓰거나 못 끝낸 할 일만 있는 날은 공부한 날이 아니다", () => {
    const dates = getStudiedDates(["2026-12-01"], [record("DB", 1, "2026-12-02")], [
      day("2026-12-03", { csReviewed: 1 }),
      day("2026-12-04", { memo: "피곤", todos: [{ id: "1", text: "a", done: false }] }),
      day("2026-12-05", { todos: [{ id: "1", text: "a", done: true }] }),
    ], Date.now());
    expect([...dates].sort()).toEqual(["2026-12-01", "2026-12-02", "2026-12-03", "2026-12-05"]);
  });
  it("자정을 넘겨 푼 문제는 전날 기록이고, 직접 넣은 기록은 적힌 날짜를 따른다", () => {
    const solvedAt = new Date("2026-12-26T00:40:00+09:00");
    expect(getSolveStudyDate({ source: "baekjoonhub", dateKey: "2026-12-26", solvedAt })).toBe("2026-12-25");
    expect(getSolveStudyDate({ source: "manual", dateKey: "2026-12-26", solvedAt })).toBe("2026-12-26");
  });
  it("같은 시험을 두 번 봤을 때만 변화를 보여준다", () => {
    const progress = getExamProgress([record("DB", 15, "2026-12-01"), record("DB", 21, "2026-12-20"), record("NET", 10, "2026-12-05")]);
    expect(progress).toEqual([
      { title: "DB", correct: 21, total: 30, change: 6 },
      { title: "NET", correct: 10, total: 30, change: null },
    ]);
  });
  it("1월에는 지난해 12월과 비교한다", () => {
    expect(getMonthlySolves(["2027-01-02", "2026-12-31", "2026-12-01", "2026-11-30"], "2027-01-05")).toEqual({ current: 1, previous: 2 });
  });
});
