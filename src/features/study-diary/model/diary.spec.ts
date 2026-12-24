import { describe, it, expect } from "vitest";
import { getExamProgress, getLeftovers, getMonthlySolves, getStudiedDates, getWeek } from "./diary";
import type { ExamRecord } from "@/entities/exam-note/model/exam-note.type";
import type { StudyDay } from "@/entities/study-day/model/study-day.type";

const day = (dateKey: string, patch: Partial<StudyDay> = {}): StudyDay => ({ dateKey, todos: [], memo: "", csReviewed: 0, ...patch });
const record = (title: string, correct: number, date: string): ExamRecord => ({
  id: title + date, userId: "u", title, correct, total: 30, durationSec: null, topics: [], takenAt: Date.parse(`${date}T12:00:00+09:00`),
});

describe("공부 다이어리", () => {
  it("한 주는 월요일에 시작한다", () => {
    expect(getWeek("2026-12-25")).toEqual(["2026-12-21", "2026-12-22", "2026-12-23", "2026-12-24", "2026-12-25", "2026-12-26", "2026-12-27"]);
    expect(getWeek("2026-12-27")[0]).toBe("2026-12-21");
  });
  it("메모만 쓰거나 못 끝낸 할 일만 있는 날은 공부한 날이 아니다", () => {
    const dates = getStudiedDates(["2026-12-01"], [record("DB", 1, "2026-12-02")], [
      day("2026-12-03", { csReviewed: 1 }),
      day("2026-12-04", { memo: "피곤", todos: [{ id: "1", text: "a", done: false }] }),
      day("2026-12-05", { todos: [{ id: "1", text: "a", done: true }] }),
    ]);
    expect([...dates].sort()).toEqual(["2026-12-01", "2026-12-02", "2026-12-03", "2026-12-05"]);
  });
  it("못 끝낸 할 일만, 이미 옮긴 것은 빼고 가져온다", () => {
    const todos = [{ id: "1", text: "a", done: false }, { id: "2", text: "b", done: true }, { id: "3", text: "c", done: false }];
    const left = getLeftovers(day("x", { todos }), day("y", { todos: [{ id: "9", text: "c", done: false }] }));
    expect(left.map((todo) => todo.text)).toEqual(["a"]);
    expect(getLeftovers(undefined, undefined)).toEqual([]);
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
