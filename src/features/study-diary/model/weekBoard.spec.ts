import { describe, expect, it } from "vitest";
import { getBoardArea, getBoardDone } from "./weekBoard";

const step = (label: string, path: string | null, more = {}) => ({ label, path, minutes: 30, isDone: true, ...more });
const onToggle = () => undefined;

describe("이번 주 보드", () => {
  it("할 일의 분야를 알아본다", () => {
    expect(getBoardArea(step("JS 문법 재시험: 55문제", "/js-test?tab=retest"))).toBe("coding");
    expect(getBoardArea(step("되돌아오기", "https://www.codetree.ai/a"))).toBe("coding");
    expect(getBoardArea(step("면접 대비: 내 답변 2개 연습하기", "/interview"))).toBe("interview");
    expect(getBoardArea(step("AICE 코드 외우기: 시각화 3개", "/aice"))).toBe("aice");
    expect(getBoardArea(step("쉬어 가기", null))).toBeNull();
  });

  it("최근 날부터 모으고, 오늘 것은 겹치지 않게 적는다", () => {
    const done = getBoardDone({
      todayKey: "2027-01-02",
      entries: [
        { step: step("면접 대비: 내 답변 2개 연습하기", "/interview", { from: "2027-01-01" }), onToggle, isAuto: false },
        { step: step("AICE 코드 외우기", "/aice", { isDone: false }), onToggle, isAuto: false },
      ],
      days: [
        { dateKey: "2027-01-01", done: [{ label: "JS 외우기 3일차", area: "coding", lead: 2 }] },
        { dateKey: "2027-01-02", done: [{ label: "면접 2개", area: "interview", lead: -1 }, { label: "코드트리 1문제", area: "coding", lead: 0 }] },
        { dateKey: "2027-01-03", done: [] },
      ],
      commuteQuestions: new Map([["2027-01-01", [{ id: "a", question: "가", isDone: true }, { id: "b", question: "나", isDone: false }]]]),
    });
    expect(done.map(({ dateKey, items }) => [dateKey, items.map(({ label, note }) => [label, note].filter(Boolean).join("/"))])).toEqual([
      ["2027-01-02", ["면접 대비: 내 답변 2개 연습하기/어제 계획", "코드트리 1문제"]],
      ["2027-01-01", ["JS 외우기 3일차/2일 빨리", "면접 질문 1개 읽기"]],
    ]);
  });

  it("직접 체크한 오늘 것만 되돌릴 수 있다", () => {
    const entries = [true, false].map((isAuto) => ({ step: step("CS 필기 공부하기", "/theory"), onToggle, isAuto }));
    const [{ items }] = getBoardDone({ todayKey: "2027-01-02", entries, days: [{ dateKey: "2027-01-02", done: [] }], commuteQuestions: new Map() });
    expect(items.map(({ onUndo }) => Boolean(onUndo))).toEqual([false, true]);
  });
});
