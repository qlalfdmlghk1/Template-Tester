import { describe, expect, it } from "vitest";
import { parseNote } from "./note";

describe("parseNote", () => {
  it("메모를 종류별로 나눈다", () => {
    const note = parseNote(
      [
        "Claude가 쓴 초안이에요. 사실과 말투를 확인하고 내 말로 고치기",
        "키워드: 목표로 입과 → 화면 맡음 → 이탈률 21.7% → 13.5%",
        "임원 면접에서는 답이 길어졌음",
        "짧은 버전(임원 면접용, 약 15초): 가까이에서 볼 수 있기 때문입니다.",
        '꼬리질문 "관심이 없나요?" → 함께 본다고 답하기',
        "예상 꼬리질문: 실패하면? → 로그인 화면으로 이동.",
        "확인할 것: 라이브러리 이름",
      ].join("\n"),
    );
    expect(note).toEqual({
      isDraft: true,
      keywords: ["목표로 입과", "화면 맡음", "이탈률 21.7% → 13.5%"],
      isFlow: true,
      short: { hint: "임원 면접용, 약 15초", text: "가까이에서 볼 수 있기 때문입니다." },
      followUps: [
        { question: "관심이 없나요?", answer: "함께 본다고 답하기" },
        { question: "실패하면?", answer: "로그인 화면으로 이동." },
      ],
      past: null,
      fix: null,
      checks: ["라이브러리 이름"],
      tips: ["임원 면접에서는 답이 길어졌음"],
    });
  });
  it("쉼표로 나눈 키워드는 순서가 아니고, 괄호 안은 나누지 않는다", () => {
    expect(parseNote("키워드: 60초 → 5초, 분석(실시간, VIP), 테스트")).toMatchObject({ isFlow: false, keywords: ["60초 → 5초", "분석(실시간, VIP)", "테스트"] });
  });
  it("키워드 뒤에 붙은 말은 조심할 점으로 옮긴다", () => {
    expect(parseNote("키워드 = 시작 → 근거. 비교하지 않기. 짧게")).toMatchObject({ keywords: ["시작", "근거"], tips: ["비교하지 않기. 짧게"] });
  });
  it("했던 답과 고칠 답을 짝짓고, 모르는 모양은 잃지 않는다", () => {
    expect(parseNote('그때 답: 빨랐다\n이렇게 고치기: 조건부터\n꼬리질문에 답할 문장 준비\n"A?" 꼬리질문 준비')).toMatchObject({ past: "빨랐다", fix: "조건부터", tips: ["꼬리질문에 답할 문장 준비", '"A?" 꼬리질문 준비'], followUps: [] });
  });
});
