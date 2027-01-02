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
  describe("회사마다 달라지는 답변", () => {
    const core = (category: InterviewAnswer["category"], names: string[], start: number) => names.map((id, index) => item(id, { category, isCore: true, order: start + index }));
    const answers = [
      item("자기소개", { isCore: true, isPerCompany: true, answer: "### 가온 · 개발\n\n답", order: 0 }),
      item("마지막 말", { isCore: true, isPerCompany: true, order: 1 }),
      ...core("인성", ["인1", "인2"], 2),
      ...core("경험", ["경1", "경2"], 10),
      ...core("직무", ["직1", "직2"], 20),
      ...core("기술", ["기1", "기2"], 30),
    ];
    const practice = (names: string[], practicedOn: string) => answers.map((answer) => (names.includes(answer.id) ? { ...answer, practicedOn, result: "good" as const } : answer));

    it("면접이 없으면 빼고, 분야마다 하나씩 낸다. 토요일에 연습해도 그대로다", () => {
      expect(ids(getWeeklyAnswers(answers, MON))).toEqual(["인1", "경1", "직1", "기1"]);
      expect(ids(getPracticeQueue(practice(["인1", "경1"], SAT), "2027-01-03"))).toEqual(["직1", "기1", "인2", "경2", "직2", "기2"]);
      expect(ids(getWeeklyAnswers(practice(["인1", "경1", "직1", "기1"], SAT), "2027-01-04"))).toEqual(["인2", "경2", "직2", "기2"]);
    });
    it("면접이 잡히면 맨 앞에 나온다", () => {
      expect(ids(getWeeklyAnswers(answers, MON, true))).toEqual(["자기소개", "마지막 말", "인1", "경1"]);
      // 전에 연습했어도 다른 회사 면접이면 다시 본다
      expect(ids(getPracticeQueue(practice(["자기소개"], "2026-12-20"), MON, true)).slice(0, 3)).toEqual(["마지막 말", "자기소개", "인1"]);
    });
    it("지원할 때가 되면 회사별로 적어 둔 답변을 한 번만 연습한다", () => {
      expect(ids(getWeeklyAnswers(answers, "2027-02-14"))[0]).toBe("인1");
      expect(ids(getWeeklyAnswers(answers, "2027-02-15")).slice(0, 2)).toEqual(["자기소개", "인1"]);
      expect(ids(getWeeklyAnswers(practice(["자기소개"], "2027-02-20"), "2027-02-22"))[0]).toBe("인1");
    });
  });
  it("이번 주에 본 질문만 센다", () => {
    const answers = ["a", "b", "c", "d"].map((id, order) => item(id, { order, reviewedOn: id === "a" ? MON : "2026-12-24" }));
    expect(getReviewProgress(answers, MON)).toEqual({ reviewed: 1, total: 4 });
  });
});

describe("답변 저장", () => {
  it("고치면 앞의 답변을 남기고, 그대로면 저장하지 않는다", () => {
    expect(getEditPatch(item("a"), " 새 답 ")).toEqual({ answer: "새 답", previousAnswer: "답" });
    expect(getEditPatch(item("a"), "답")).toEqual({});
    expect(getEditPatch(item("a"), "==답==")).toEqual({ answer: "==답==" });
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
  it("기출만 고르고, 나온 회사로도 찾는다", () => {
    const asked = [item("가", { askedBy: "가온" }), item("나", { askedBy: "" }), item("다")];
    expect(filterAnswers(asked, { keyword: "", category: null, isEmptyOnly: false, isAskedOnly: true })).toHaveLength(2);
    expect(filterAnswers(asked, { keyword: "가온", category: null, isEmptyOnly: false }).map(({ question }) => question)).toEqual(["가"]);
  });
  it("분야와 답변 없는 것을 함께 고른다", () => expect(find({ category: "경험", isEmptyOnly: true })).toEqual(["지도 API를 쓴 이유"]));
});
