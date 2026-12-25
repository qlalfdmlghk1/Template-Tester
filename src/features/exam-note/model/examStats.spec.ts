import { describe, it, expect } from "vitest";
import { getExamTrends, getTopicAccuracy, getWeeklyReviews } from "./examStats";
import type { ExamRecord, ExamTopicScore } from "@/entities/exam-note/model/exam-note.type";

const record = (title: string, date: string, correct: number, topics: ExamTopicScore[] = []): ExamRecord => ({
  id: title + date, userId: "u", title, correct, total: 30, durationSec: null, topics, takenAt: Date.parse(`${date}T12:00:00+09:00`),
});

describe("시험 통계", () => {
  it("두 번 이상 본 시험만 오래된 응시부터 보여준다", () => {
    const trends = getExamTrends([record("DB", "2026-12-20", 24), record("NET", "2026-12-21", 10), record("DB", "2026-12-01", 15)]);
    expect(trends).toHaveLength(1);
    expect(trends[0].attempts.map(({ label, rate }) => [label, rate])).toEqual([["12/1", 50], ["12/20", 80]]);
  });
  it("다시 푼 문제를 주마다 더하고, 처음 푼 주부터 보여준다", () => {
    const days = [{ dateKey: "2026-12-15", csReviewed: 3 }, { dateKey: "2026-12-20", csReviewed: 2 }, { dateKey: "2026-12-01", csReviewed: 0 }];
    expect(getWeeklyReviews(days, "2026-12-26")).toEqual([{ label: "12/14", count: 5 }, { label: "12/21", count: 0 }]);
    expect(getWeeklyReviews([], "2026-12-26")).toEqual([]);
  });
  it("주제별 정답률은 시험마다 최근 회차만 더해 낮은 순으로 낸다", () => {
    const result = getTopicAccuracy([
      record("DB", "2026-12-01", 1, [{ name: "SQL", correct: 0, total: 5 }]),
      record("DB", "2026-12-20", 1, [{ name: "SQL", correct: 4, total: 5 }, { name: "정규화", correct: 1, total: 4 }]),
      record("DB2", "2026-12-10", 1, [{ name: "SQL", correct: 1, total: 5 }]),
    ]);
    expect(result.map(({ name, rate }) => [name, rate])).toEqual([["정규화", 25], ["SQL", 50]]);
  });
});
