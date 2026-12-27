import { describe, expect, it } from "vitest";
import { addVersion, getAnswerView, getTargets, parseVersions, replaceVersionText, toVersionName } from "./answerVersion";
import type { InterviewAnswer } from "./interview-answer.type";

const SPLIT = "### 가온 · 기획\n\n> 짧게\n> 천천히\n\n기획 답변\n\n둘째 문단\n\n### 한빛 · 개발\n\n개발 답변";
const make = (patch: Partial<InterviewAnswer> = {}): InterviewAnswer => ({ id: "a", category: "인성", question: "질문", answer: SPLIT, note: "공통", isMissed: false, isCore: false, userId: "u", order: 0, previousAnswer: "", practicedOn: null, result: null, ...patch });

describe("회사별 답변", () => {
  it("이름, 조심할 점, 글로 나눠 읽는다", () => {
    expect(parseVersions(SPLIT)).toEqual([
      { name: "가온 · 기획", note: "짧게\n천천히", text: "기획 답변\n\n둘째 문단" },
      { name: "한빛 · 개발", note: "", text: "개발 답변" },
    ]);
    expect(parseVersions("그냥 답변\n\n### 제목")).toEqual([]);
  });
  it("보고 있는 버전만 고치고 나머지는 그대로 둔다", () => {
    expect(replaceVersionText(SPLIT, "가온 · 기획", "기획 답변\n\n둘째 문단")).toBe(SPLIT);
    expect(replaceVersionText(SPLIT, "한빛 · 개발", "새 답변\n### 제목")).toBe(SPLIT.replace("개발 답변", "새 답변\n#### 제목"));
    expect(replaceVersionText("답", null, "### 새 답")).toBe("#### 새 답");
  });
  it("새 버전은 맨 위에 더하고, 나누지 않은 답변은 기본으로 남긴다", () => {
    expect(parseVersions(addVersion(SPLIT, "새길", "답")).map(({ name }) => name)).toEqual(["새길", "가온 · 기획", "한빛 · 개발"]);
    expect(addVersion("원래 답", "새길", "답")).toBe("### 새길\n\n답\n\n### 기본\n\n원래 답");
    expect(addVersion("", "새길", "답")).toBe("### 새길\n\n답");
  });
  it("직접 고른 것, 준비하는 회사, 기본, 맨 위 순서로 보여준다", () => {
    expect(getAnswerView(make(), null)).toMatchObject({ version: "가온 · 기획", answer: "기획 답변\n\n둘째 문단", note: "공통\n짧게\n천천히" });
    expect(getAnswerView(make(), "한빛 · 개발").answer).toBe("개발 답변");
    expect(getAnswerView(make(), "한빛").version).toBe("한빛 · 개발");
    expect(getAnswerView(make(), "한빛 · 개발", "가온 · 기획").version).toBe("가온 · 기획");
    expect(getAnswerView(make({ answer: addVersion("원래 답", "새길", "답") }), "없는 회사").version).toBe("기본");
    expect(getAnswerView(make({ answer: "하나" }), "한빛")).toMatchObject({ version: null, versions: [], answer: "하나" });
  });
  it("예전 답변은 고친 버전에만 보인다", () => {
    const item = make({ previousAnswer: SPLIT.replace("개발 답변", "옛 답변") });
    expect(getAnswerView(item, "한빛").previousAnswer).toBe("옛 답변");
    expect(getAnswerView(item, "가온").previousAnswer).toBe("");
  });
  it("준비하는 회사 목록과 이름을 만든다", () => {
    expect(getTargets([make(), make({ answer: "### 기본\n\n답\n\n### 가온 · 기획\n\n답" })])).toEqual(["가온 · 기획", "한빛 · 개발"]);
    expect(toVersionName(" 가온  소프트 ", "")).toBe("가온 소프트");
    expect(toVersionName("가온", "기획")).toBe("가온 · 기획");
  });
});
