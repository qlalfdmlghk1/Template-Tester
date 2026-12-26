import { describe, expect, it } from "vitest";
import type { InterviewAnswer } from "@/entities/interview-answer/model/interview-answer.type";
import { filterAnswers, formatSeconds, getEditPatch, getPracticeQueue, getReviewProgress, getSpeakingSeconds, getWeeklyAnswers } from "./practice";

const item = (id: string, patch: Partial<InterviewAnswer> = {}): InterviewAnswer => ({
  id, userId: "u1", order: 0, category: "인성", question: id, answer: "답", note: "", isMissed: false, isCore: false, previousAnswer: "", practicedOn: null, result: null, ...patch,
});

describe("면접 연습 순서", () => {
  const MON = "2026-12-28";
  const SAT = "2027-01-02";
  const ids = (items: InterviewAnswer[]) => items.map(({ id }) => id);

  it("고친 것 둘, 핵심 질문, 답변이 있는 것, 없는 것, 오래된 것 순서로 낸다", () => {
    const answers = [
      item("없음", { answer: "" }),
      item("좋음", { practicedOn: "2026-12-20", result: "good" }),
      item("있음"),
      item("막힘", { isMissed: true, isCore: true, answer: "" }),
      item("고침3", { practicedOn: "2026-12-27", result: "fix" }),
      item("고침1", { practicedOn: "2026-12-19", result: "fix" }),
      item("고침2", { practicedOn: "2026-12-26", result: "fix" }),
      item("이번 주에 함", { practicedOn: MON, result: "good" }),
    ];
    const expected = ["고침1", "고침2", "막힘", "있음", "없음", "좋음", "고침3"];
    expect(ids(getPracticeQueue(answers, MON))).toEqual(expected);
    expect(ids(getPracticeQueue(answers, SAT))).toEqual(expected);
  });
  it("이번 주 질문은 넷이고, 토요일에 연습해도 그대로다", () => {
    const answers = ["a", "b", "c", "d", "e"].map((id, order) => item(id, { order }));
    expect(ids(getWeeklyAnswers(answers, MON))).toEqual(["a", "b", "c", "d"]);
    const saturday = answers.map((answer) => (["a", "b"].includes(answer.id) ? { ...answer, practicedOn: SAT, result: "good" as const } : answer));
    expect(ids(getWeeklyAnswers(saturday, "2027-01-03"))).toEqual(["a", "b", "c", "d"]);
    expect(ids(getPracticeQueue(saturday, "2027-01-03")).slice(0, 2)).toEqual(["c", "d"]);
  });
  it("월요일부터 하루에 하나씩 봤는지 잰다", () => {
    const answers = ["a", "b", "c", "d"].map((id, order) => item(id, { order, reviewedOn: id === "a" ? MON : "2026-12-24" }));
    expect(getReviewProgress(answers, MON)).toEqual({ reviewed: 1, total: 4, isBehind: false });
    expect(getReviewProgress(answers, "2026-12-29").isBehind).toBe(true);
    expect(getReviewProgress(answers, SAT).isBehind).toBe(false);
  });
});

describe("답변 저장", () => {
  it("고치면 앞의 답변을 남기고, 그대로면 저장하지 않는다", () => {
    expect(getEditPatch(item("a"), " 새 답 ")).toEqual({ answer: "새 답", previousAnswer: "답" });
    expect(getEditPatch(item("a"), "답")).toEqual({});
  });
  it("말하는 시간을 잰다", () => {
    expect(getSpeakingSeconds("가 ".repeat(330))).toBe(60);
    expect([80, 60, 45].map(formatSeconds)).toEqual(["1분 20초", "1분", "45초"]);
  });
});

describe("답변 찾기", () => {
  const answers = [
    item("지도 API를 쓴 이유", { order: 2, category: "경험", answer: "" }),
    item("알림 기능", { order: 1, category: "경험", answer: "네이버 지도 api로 거리를 쟀어요" }),
    item("자기소개", { order: 3, isCore: true }),
  ];
  const find = (filter: Partial<Parameters<typeof filterAnswers>[1]>) => filterAnswers(answers, { keyword: "", category: null, isEmptyOnly: false, ...filter }).map(({ id }) => id);

  it("핵심 질문을 맨 위에 둔다", () => expect(find({})).toEqual(["자기소개", "알림 기능", "지도 API를 쓴 이유"]));
  it("띄어쓰기와 대소문자를 따지지 않고, 질문에 있는 것을 먼저 낸다", () => expect(find({ keyword: " 지도Api " })).toEqual(["지도 API를 쓴 이유", "알림 기능"]));
  it("분야와 답변 없는 것을 함께 고른다", () => expect(find({ category: "경험", isEmptyOnly: true })).toEqual(["지도 API를 쓴 이유"]));
});
