import { describe, expect, it } from "vitest";
import { getAnswerView } from "./answerVersion";
import { carryHighlights, cleanHighlights, formatHighlights, parseHighlights } from "./highlight";
import type { InterviewAnswer } from "./interview-answer.type";

const words = (text: string, highlights: { start: number; end: number }[]) => highlights.map(({ start, end }) => text.slice(start, end));
const at = (text: string, word: string) => ({ start: text.indexOf(word), end: text.indexOf(word) + word.length });

describe("형광펜", () => {
  it("읽은 것을 다시 적으면 같은 글이 된다", () => {
    const source = "==일의 구조==를 설계합니다.\n\n==18일== ==98.9%==로 높였습니다.";
    const { text, highlights } = parseHighlights(source);
    expect(text).toBe("일의 구조를 설계합니다.\n\n18일 98.9%로 높였습니다.");
    expect(words(text, highlights)).toEqual(["일의 구조", "18일", "98.9%"]);
    expect(formatHighlights(text, highlights)).toBe(source);
  });
  it("코드의 등호를 형광펜으로 읽지 않는다", () => {
    for (const source of ["== 와 === 의 차이", "a == b && c == d", "==와 ===의 차이", "==와==="]) expect(parseHighlights(source)).toEqual({ text: source, highlights: [] });
    expect(cleanHighlights("a===b", [{ start: 0, end: 5 }])).toEqual([]);
  });
  it("빈칸을 빼고, 여러 줄은 나누고, 겹치면 잇는다", () => {
    const text = "가나 다라\n\n마바";
    expect(words(text, cleanHighlights(text, [{ start: 1, end: text.length }, { start: 0, end: 2 }]))).toEqual(["가나 다라", "마바"]);
    expect(words(text, cleanHighlights(text, [{ start: 1, end: 3 }]))).toEqual(["나"]);
  });
  it("답변을 고쳐도 남아 있는 말은 그대로 칠한다", () => {
    const before = "결과로 결과를 높였고, 기준을 세웠습니다.";
    const highlights = [{ start: 4, end: 6 }, at(before, "기준")];
    const after = `먼저, ${before}`;
    expect(carryHighlights(before, highlights, after).map(({ start }) => start)).toEqual([8, after.indexOf("기준")]);
    expect(words("결과로 결과를 높였습니다.", carryHighlights(before, highlights, "결과로 결과를 높였습니다."))).toEqual(["결과"]);
  });
  it("화면에는 표시를 뺀 답변을 보여주고, 저장된 글은 그대로 둔다", () => {
    const item = { answer: "==답==이에요", previousAnswer: "==답==", note: "" } as InterviewAnswer;
    expect(getAnswerView(item, null)).toMatchObject({ answer: "답이에요", previousAnswer: "답", highlights: [{ start: 0, end: 1 }], source: { answer: "==답==이에요" } });
    const versioned = { ...item, answer: "### 가온\n\n==답==이에요", previousAnswer: "### 가온\n\n답이에요" };
    // 형광펜만 칠한 것은 답변을 고친 것이 아니다
    expect(getAnswerView(versioned, null)).toMatchObject({ answer: "답이에요", previousAnswer: "", highlights: [{ start: 0, end: 1 }] });
  });
});
