import { describe, expect, it } from "vitest";
import { appendAnswer, parseAnswerFile, replaceAnswer } from "./answerFile";

const FILE = `# 인성 질문

## 자기소개

<!-- id: intro | 핵심 -->

> 짧게
> 결론부터

안녕하세요.

> 인용문도 답변이다

## 막힌 질문

<!-- id: missed | 막힘 -->

## id 없는 질문

답
`;

describe("면접 답변 파일", () => {
  it("질문, 조심할 점, 답변을 나눠 읽고 id가 없으면 건너뛴다", () => {
    expect(parseAnswerFile(FILE, "인성")).toEqual([
      { id: "intro", category: "인성", question: "자기소개", note: "짧게\n결론부터", answer: "안녕하세요.\n\n> 인용문도 답변이다", isMissed: false, isCore: true },
      { id: "missed", category: "인성", question: "막힌 질문", note: "", answer: "", isMissed: true, isCore: true },
    ]);
  });
  it("한 답변만 바꾸고 나머지는 그대로 둔다", () => {
    const next = replaceAnswer(FILE, "missed", "새 답변\n\n## 제목")!;
    expect(next.slice(0, FILE.indexOf("<!-- id: missed"))).toBe(FILE.slice(0, FILE.indexOf("<!-- id: missed")));
    expect(next.endsWith("## id 없는 질문\n\n답\n")).toBe(true);
    expect(parseAnswerFile(next, "인성").map(({ answer }) => answer)).toEqual(["안녕하세요.\n\n> 인용문도 답변이다", "새 답변\n\n### 제목"]);
    expect(replaceAnswer(FILE, "missed", "")).toBe(FILE);
    expect(replaceAnswer(FILE, "없음", "답")).toBeNull();
  });
  it("레포에 없는 질문은 끝에 더하고, 더한 것을 그대로 읽는다", () => {
    const added = { id: "new", category: "인성" as const, question: "새 질문", note: "첫 줄\n둘째 줄", answer: "답", isMissed: true, isCore: true };
    expect(parseAnswerFile(appendAnswer(FILE, added), "인성").at(-1)).toEqual(added);
    const bare = { ...added, note: "", answer: "", isMissed: false, isCore: false };
    expect(parseAnswerFile(appendAnswer(FILE, bare), "인성").at(-1)).toEqual(bare);
  });
  it("답변의 $ 같은 글자도 그대로 넣는다", () => {
    expect(replaceAnswer(FILE, "intro", "값 $1 $&")).toContain("\n값 $1 $&\n");
  });
});
