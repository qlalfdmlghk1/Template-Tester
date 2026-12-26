import { afterEach, describe, expect, it, vi } from "vitest";
import { getAnswerChanges, pushAnswer } from "./answerSync";
import type { InterviewAnswer, InterviewAnswerInput } from "./interview-answer.type";

const input = (id: string, answer = "답"): InterviewAnswerInput => ({ id, category: "인성", question: id, answer, note: "", isMissed: false, isCore: false });
const saved = (id: string, order: number, patch: Partial<InterviewAnswer> = {}): InterviewAnswer => ({ ...input(id), userId: "u", order, previousAnswer: "", practicedOn: null, result: null, ...patch });

describe("레포와 맞추기", () => {
  it("새 질문과 바뀐 것만 고르고, 보내지 못한 답변은 지킨다", () => {
    const answers = [saved("same", 0), saved("changed", 1), saved("mine", 2, { answer: "내가 고침", isUnsynced: true }), saved("gone", 3)];
    const changes = getAnswerChanges(answers, [input("same"), input("changed", "레포에서 고침"), input("mine", "예전"), input("new")]);
    expect(changes.upserts.map(({ input: item, isNew }) => [item.id, item.answer, isNew])).toEqual([["changed", "레포에서 고침", false], ["new", "답", true]]);
    expect(changes.removedIds).toEqual(["gone"]);
  });
  it("절반 넘게 사라져 보이면 지우지 않는다", () => {
    expect(getAnswerChanges([saved("a", 0), saved("b", 1), saved("c", 2)], [input("a")]).removedIds).toEqual([]);
  });
});

describe("답변 보내기", () => {
  afterEach(() => vi.unstubAllGlobals());
  const toBase64 = (text: string) => Buffer.from(text).toString("base64");

  it("그사이 파일이 바뀌었으면 새로 읽어 한 번 더 저장한다", async () => {
    const files = ["## 질문\n\n<!-- id: a -->\n\n옛 답\n", "## 질문\n\n<!-- id: a -->\n\n옛 답\n\n## 새 질문\n\n<!-- id: b -->\n"];
    const puts: { sha: string; content: string }[] = [];
    let reads = 0;
    vi.stubGlobal("fetch", vi.fn(async (_url: string, init?: RequestInit) => {
      if (init?.method !== "PUT") return new Response(JSON.stringify({ content: toBase64(files[reads]), sha: `s${reads++}` }));
      puts.push(JSON.parse(String(init.body)));
      return new Response("{}", { status: puts.length === 1 ? 409 : 200 });
    }));
    await pushAnswer({ owner: "o", repo: "r", token: "t" }, { ...input("a", "새 답"), question: "질문" });
    expect(puts.map(({ sha }) => sha)).toEqual(["s0", "s1"]);
    expect(Buffer.from(puts[1].content, "base64").toString()).toBe("## 질문\n\n<!-- id: a -->\n\n새 답\n\n## 새 질문\n\n<!-- id: b -->\n");
  });
});
