import { describe, it, expect } from "vitest";
import { parseExamImport } from "./examImport";
import { isCorrectAnswer } from "./answer";

const base = {
  app: "upsolve", title: "DB 진단", correct: 28, total: 30, takenAt: 1000, durationSec: 60,
  topics: [{ name: "SQL", correct: 4, total: 6 }],
  questions: [
    { topic: "SQL", type: "choice", question: "<u>옳은</u> 것은?", choices: ["가", "나"], answer: "나", explanation: "해설", myAnswer: "가", reason: "wrong" },
    { topic: "SQL", type: "short", question: "그룹 조건 절은?", answer: "HAVING", accept: ["^having(절)?$"], myAnswer: "having", reason: "confused" },
  ],
};
const parse = (patch: object = {}) => parseExamImport(JSON.stringify({ ...base, ...patch }));

describe("parseExamImport", () => {
  it("앞뒤에 다른 글이 있어도 읽고 밑줄을 강조로 바꾼다", () => {
    const exam = parseExamImport(`결과입니다\n${JSON.stringify(base)}\n끝`);
    expect(exam.questions).toHaveLength(2);
    expect(exam.questions[0].question).toBe("**옳은** 것은?");
    expect(exam.questions[1].reason).toBe("confused");
  });
  it("예전 '결과 복사' 글이면 알맞은 버튼을 안내한다", () => {
    expect(() => parseExamImport("[서브넷 모의고사 결과] 3/13")).toThrow("문제 내용이 빠진");
  });
  it("잘린 글과 다른 형식은 거부한다", () => {
    expect(() => parseExamImport('{"app":"upsolve","a":{}')).toThrow("잘린");
    expect(() => parse({ app: "other" })).toThrow("읽을 수 있는");
  });
  it("정답이 보기에 없는 문제가 있으면 조용히 빼지 않고 멈춘다", () => {
    expect(() => parse({ questions: [{ ...base.questions[0], answer: "다" }] })).toThrow("1번째 문제");
  });
  it("맞힌 수가 전체보다 많으면 거부한다", () => {
    expect(() => parse({ correct: 31 })).toThrow("점수");
  });
});

describe("isCorrectAnswer", () => {
  const short = parse().questions[1];
  it("띄어쓰기와 대소문자를 무시하고 인정 표현도 맞게 본다", () => {
    expect(isCorrectAnswer(short, " Having 절 ")).toBe(true);
    expect(isCorrectAnswer(short, "where")).toBe(false);
    expect(isCorrectAnswer(short, " ")).toBe(false);
  });
  it("깨진 정규식이 있어도 오류가 나지 않는다", () => {
    expect(isCorrectAnswer({ ...short, accept: ["("] }, "x")).toBe(false);
  });
});
