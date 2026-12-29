import { describe, it, expect } from "vitest";
import { getUpcomingInterview, cleanInterviewReview, getPracticeQuestions, upsertInterview } from "./interview";
import type { InterviewReview } from "./interview";

const review = (id: string, dateKey: string, patch: Partial<InterviewReview> = {}): InterviewReview => ({
  id, dateKey, round: "1차 면접", regret: "", questions: [{ id: `${id}-q`, question: `${id} 질문`, answer: "", isPracticing: true }], ...patch,
});

describe("면접 후기", () => {
  it("질문 없는 칸은 버리고, 아무것도 없으면 저장하지 않는다", () => {
    const blank = { id: "b", question: "  ", answer: "답만 있음", isPracticing: true };
    expect(cleanInterviewReview(review("a", "2026-12-01", { questions: [blank] }))).toBeNull();
    expect(cleanInterviewReview(review("a", "2026-12-01", { questions: [blank], regret: " 떨었다 " }))).toMatchObject({ questions: [], regret: "떨었다" });
  });
  it("고친 후기는 하나로 남고 최근 면접이 위로 온다", () => {
    const list = upsertInterview([review("a", "2026-12-01"), review("b", "2026-11-01")], review("b", "2026-12-20"));
    expect(list.map((item) => item.id)).toEqual(["b", "a"]);
  });
  it("다시 연습할 질문만 최근 면접부터 모은다", () => {
    const skipped = review("c", "2026-12-25", { questions: [{ id: "x", question: "x", answer: "", isPracticing: false }] });
    const questions = getPracticeQuestions([
      { id: "1", name: "가", interviews: [review("a", "2026-12-01"), skipped] },
      { id: "2", name: "나", interviews: [review("b", "2026-12-10")] },
      { id: "3", name: "다" },
    ]);
    expect(questions.map((item) => [item.companyName, item.question])).toEqual([["나", "b 질문"], ["가", "a 질문"]]);
  });
});

describe("잡힌 면접", () => {
  it("오늘부터 가장 가까운 면접을 고르고, 지난 면접은 뺀다", () => {
    const companies = [{ name: "가온", nextInterviewOn: "2027-01-20" }, { name: "한빛", nextInterviewOn: "2027-01-10" }, { name: "지난 곳", nextInterviewOn: "2027-01-01" }, { name: "없음" }];
    expect(getUpcomingInterview(companies, "2027-01-10")).toEqual({ companyName: "한빛", dateKey: "2027-01-10" });
    expect(getUpcomingInterview(companies, "2027-01-11")?.companyName).toBe("가온");
    expect(getUpcomingInterview(companies, "2027-02-01")).toBeNull();
  });
});
