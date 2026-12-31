import { describe, expect, it } from "vitest";
import { SHEET_IDS, importSheetResult, parseSheetResult } from "./importResult";
import { JS_IDS, getJsItem } from "./items";
import { createJsTest, getCorrectCount, getFocusIds, getWeakIds, submitJsAnswer } from "./jsTest";

const DAY = "2026-12-29";
/** 시험지가 복사해 주는 글 */
const makeSheet = (wrong: [number, string][], flags = "없음", variant: "a" | "b" = "a") =>
  [
    `[JS 기본 문법 점검 TEST] ${SHEET_IDS.length - wrong.length}/${SHEET_IDS.length} · 41분 4초`,
    "주제별: 입력 5/6",
    "오답:",
    ...wrong.map(([number, answer]) => `${number}번 내 답: ${answer.replace(/\n/g, " ⏎ ")} / 정답: ${getJsItem(SHEET_IDS[number - 1])![variant].answer.replace(/\n/g, " ⏎ ")}`),
    `헷갈림: ${flags}`,
  ].join("\n");
const parse = (text: string) => {
  const parsed = parseSheetResult(text);
  if ("error" in parsed) throw new Error(parsed.error);
  return parsed.result;
};

describe("시험지 결과 가져오기", () => {
  const sheet = makeSheet([[5, "a / b"], [12, "let temp = a;\nlet a = b;"], [30, "미응답"]], "7번, 9번");

  it("틀린 문제와 쓴 답, 헷갈린 문제를 읽는다", () => {
    const { variant, wrong, flags } = parse(sheet);
    expect(variant).toBe("a");
    expect([...wrong]).toEqual([["in5", "a / b"], ["ou6", "let temp = a;\nlet a = b;"], ["me6", ""]]);
    expect(flags).toEqual(["ou1", "ou3"]);
    expect(parse(sheet.replace(/\n/g, "\r\n")).wrong.size).toBe(3);
  });
  it("두 번째 시험지를 푼 것이면 그 문제로 약점 노트를 만든다", () => {
    expect(parse(makeSheet([[1, "x"], [13, "x"]], "없음", "b")).variant).toBe("b");
  });
  it("끝난 진단이 되고, 풀다 만 기록은 두 번 틀린 것으로 세지 않는다", () => {
    const half = submitJsAnswer(createJsTest(JS_IDS), "test", "in5", "", { isCorrect: false, message: "" }, DAY);
    const state = importSheetResult(half, parse(sheet), DAY);
    expect(state.test.isFinished).toBe(true);
    expect(getCorrectCount(state.test)).toBe(53);
    expect(getWeakIds(state)).toEqual(["in5", "ou1", "ou3", "ou6", "me6"]);
    expect(state.history).toEqual([{ dateKey: DAY, kind: "test", correct: 53, total: 56 }]);
    expect(getFocusIds(state)).toEqual([]);
    expect(state.log).toEqual([]);
  });
  it("다른 글이거나 잘린 글이면 까닭을 알려준다", () => {
    expect(parseSheetResult("안녕")).toEqual({ error: "시험지에서 복사한 결과가 아니에요." });
    expect(parseSheetResult(sheet.slice(0, -20))).toHaveProperty("error");
    expect(parseSheetResult(sheet.replace(/^30번.*\n/m, ""))).toEqual({ error: "틀린 문제가 3개여야 하는데 2개만 있어요. 시험지에서 다시 복사해 주세요." });
  });
});
