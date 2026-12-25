import { describe, it, expect } from "vitest";
import { buildExamDocs, getForecast, getMastery, getNextReview, getWeakTopics, groupBySchedule, isDue, isLearned } from "./schedule";
import type { ExamImport, ExamQuestion } from "@/entities/exam-note/model/exam-note.type";

const TODAY = "2026-12-24";
const question = (text: string, reason: ExamQuestion["reason"] = "wrong"): ExamQuestion => ({
  topic: "SQL", type: "short", question: text, choices: [], answer: "a", accept: [], explanation: "", myAnswer: "b", reason,
});
const exam = (takenAt: number, questions: ExamQuestion[]): ExamImport => ({
  title: "DB", correct: 1, total: 3, durationSec: null, topics: [], takenAt, questions,
});

describe("buildExamDocs", () => {
  it("틀린 문제는 내일, 헷갈린 문제는 3일 뒤로 잡는다", () => {
    const { notes } = buildExamDocs(exam(1, [question("q1"), question("q2", "confused")]), [], "u", TODAY);
    expect(notes.map((note) => note.nextReviewDate)).toEqual(["2026-12-25", "2026-12-27"]);
    expect(notes[0].id.startsWith("u__")).toBe(true);
  });
  it("같은 결과를 다시 붙여 넣으면 복습 진행을 건드리지 않는다", () => {
    const first = buildExamDocs(exam(1, [question("q1")]), [], "u", TODAY);
    const again = buildExamDocs(exam(1, [question("q1")]), first.notes, "u", TODAY);
    expect(again.record.id).toBe(first.record.id);
    expect(again.notes).toEqual([]);
  });
  it("다른 회차에서 또 틀리면 같은 문제를 처음부터 다시 시작한다", () => {
    const first = buildExamDocs(exam(1, [question("q1")]), [], "u", TODAY);
    const learned = [{ ...first.notes[0], interval: 30 }];
    const again = buildExamDocs(exam(2, [question("q1")]), learned, "u", TODAY);
    expect(again.notes[0]).toMatchObject({ id: first.notes[0].id, interval: 0, nextReviewDate: "2026-12-25" });
  });
});

describe("복습 일정", () => {
  const note = buildExamDocs(exam(1, [question("q1")]), [], "u", TODAY).notes[0];
  it("맞힐수록 간격이 늘고 틀리면 내일로 돌아온다", () => {
    const first = getNextReview(note, "sure", note.nextReviewDate);
    const second = getNextReview(first, "sure", first.nextReviewDate);
    const third = getNextReview(second, "sure", second.nextReviewDate);
    expect([first.interval, second.interval]).toEqual([1, 6]);
    expect(third.interval).toBeGreaterThan(6);
    expect(getNextReview(third, "wrong", TODAY).nextReviewDate).toBe("2026-12-25");
  });
  it("헷갈렸으면 확실할 때보다 간격이 짧게 늘어난다", () => {
    const run = (outcome: "sure" | "unsure") => [1, 2, 3, 4].reduce((state) => getNextReview(state, outcome, state.nextReviewDate), note as ReturnType<typeof getNextReview>);
    expect(run("unsure").interval).toBeLessThan(run("sure").interval);
  });
  it("복습 날 전에 미리 맞히면 일정은 그대로 두고, 틀리면 앞당긴다", () => {
    const later = { ...note, interval: 6, repetitions: 2, nextReviewDate: "2026-12-30" };
    expect(getNextReview(later, "sure", TODAY)).toMatchObject({ interval: 6, repetitions: 2, nextReviewDate: "2026-12-30" });
    expect(getNextReview(later, "wrong", TODAY)).toMatchObject({ interval: 1, repetitions: 0, nextReviewDate: "2026-12-25" });
  });
  it("익힌 정도를 전체와 주제별로 세고, 남은 문제가 많은 주제를 먼저 둔다", () => {
    const { all, topics } = getMastery([
      { ...note, topic: "정규화", interval: 30, repetitions: 4 },
      { ...note, topic: "SQL", repetitions: 1 },
      { ...note, topic: "SQL" },
    ]);
    expect(all).toEqual({ fresh: 1, practicing: 1, learned: 1, total: 3 });
    expect(topics.map(({ name, learned }) => [name, learned])).toEqual([["SQL", 0], ["정규화", 1]]);
  });
  it("오늘과 지난 날짜만 오늘 풀 문제다", () => {
    expect(isDue({ nextReviewDate: "2026-12-23" }, TODAY)).toBe(true);
    expect(isDue({ nextReviewDate: "2026-12-25" }, TODAY)).toBe(false);
  });
  it("익힌 문제는 약한 주제에서 뺀다", () => {
    expect(isLearned({ interval: 21 })).toBe(true);
    expect(getWeakTopics([note, { ...note, topic: "정규화", interval: 21 }])).toEqual([{ name: "SQL", count: 1 }]);
  });
  it("밀린 문제는 오늘에 더하고 날짜별로 묶는다", () => {
    const notes = ["2026-12-20", TODAY, "2026-12-25", "2026-12-28", "2027-01-10"].map((nextReviewDate) => ({ ...note, nextReviewDate }));
    expect(getForecast(notes, TODAY).map((day) => day.count)).toEqual([2, 1, 0, 0, 1, 0, 0]);
    expect(getForecast(notes, TODAY)[0].weekday).toBe("목");
    expect(groupBySchedule(notes, TODAY).map((group) => [group.label, group.notes.length])).toEqual([
      ["오늘", 2], ["내일", 1], ["일주일 안에", 1], ["나중에", 1],
    ]);
  });
});
