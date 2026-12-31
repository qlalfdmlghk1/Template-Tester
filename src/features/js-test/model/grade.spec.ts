import { describe, expect, it } from "vitest";
import { JS_ITEMS } from "@/entities/js-test/model/items";
import type { JsQuestion } from "@/entities/js-test/model/js-test.type";
import { buildSource } from "@/entities/js-test/model/source";
import type { JsOutput } from "@/entities/js-test/model/source";
import { gradeAnswer, isSameCode, judge, toLiteral } from "./grade";

const run = (question: JsQuestion, code: string): JsOutput[] => new Function(`${buildSource(question, code)}\nreturn runAll();`)();
const check = (question: JsQuestion, code: string) => judge(question, run(question, code));
const get = (id: string) => JS_ITEMS.find((item) => item.id === id)!;

describe("JS 문법 채점", () => {
  it("모든 문제의 모범 답안이 정답이다", async () => {
    const failed: string[] = [];
    for (const { id, a, b } of JS_ITEMS) {
      for (const question of [a, b]) {
        const result = question.mode === "read" ? await gradeAnswer(question, question.answer) : check(question, question.answer);
        if (!result.isCorrect) failed.push(`${id}: ${result.message}`);
        if (question.mode !== "read") expect(question.expected).toHaveLength(question.tests!.length);
      }
    }
    expect(JS_ITEMS).toHaveLength(65);
    expect(failed).toEqual([]);
  });
  it("모범 답안과 달라도 결과가 맞으면 정답이다", () => {
    expect(check(get("ar1").a, "const last = arr[arr.length - 1];").isCorrect).toBe(true);
    expect(check(get("ar5").a, "Array(n).fill(0)").isCorrect).toBe(true);
  });
  it("틀린 까닭을 알려준다", async () => {
    expect(check(get("ar1").a, "arr[-1]").message).toBe("기대 6 / 내 결과 undefined");
    expect(check(get("mp2").a, "m.get(k) || -1").message).toContain("다른 입력 m = new Map([['a', 5], ['b', 0]]), k = 'b'에서 기대 0 / 내 결과 -1");
    expect(check(get("se1").a, "seen.includes(x)").message).toContain("쓸 수 없는 메서드");
    expect(check(get("in3").a, "[n, m] = lines[0].split(' ').map(Number)").message).toContain("let이나 const");
    expect(check(get("lo1").a, "const res = [];").message).toContain("return을 빠뜨렸는지");
    expect((await gradeAnswer(get("ar1").a, "  ")).isCorrect).toBe(false);
  });
  it("나중에 더한 문제는 흔한 틀린 답을 틀렸다고 한다", () => {
    const wrongs: [string, string, string][] = [
      ["ou7", "n.toString()", "Number(s)"],
      ["ou8", "a - b", "n / m"],
      ["lo7", "return n;", "function fact(x) {\n  return x === 0 ? 1 : x * fact(x - 1);\n}"],
      ["lo8", "let min = 0;\nfor (const x of arr) if (x < min) min = x;\nreturn min;", "let max = 0;\nfor (const x of arr) if (x > max) max = x;\nreturn max;"],
      ["ar7", "return arr;", "return n;"],
      ["se2", "s.remove(x);", "return logs.length;"],
      ["so6", "people.sort((a, b) => a - b)", "items.sort((a, b) => b.price - a.price)"],
      ["st10", "n.padStart(2, '0')", "`${h}:${m}`"],
    ];
    wrongs.forEach(([id, a, b]) => expect([check(get(id).a, a).isCorrect, check(get(id).b, b).isCorrect]).toEqual([false, false]));
  });
  it("값을 코드 모양으로 적는다", () => {
    expect(toLiteral([1, "a\n", { b: true }])).toBe("[1, 'a\\n', { b: true }]");
  });
});

describe("따라 쓰기", () => {
  it("띄어쓰기, 주석, 세미콜론, 따옴표 종류는 달라도 된다", () => {
    expect(isSameCode('s.replaceAll("a","b");', "s.replaceAll('a', 'b')")).toBe(true);
    expect(isSameCode("arr.shift()\narr.splice(i,1)[0]", "arr.shift()          // 맨 앞\narr.splice(i, 1)[0]  // i번째")).toBe(true);
  });
  it("따옴표 안의 빈칸이나 글자가 다르면 틀린 것으로 본다", () => {
    expect(isSameCode("line.split('').map(Number)", "line.split(' ').map(Number)")).toBe(false);
    expect(isSameCode("arr.map(x => x)", "arr.map(x => x * 2)")).toBe(false);
  });
  it("모든 외울 줄은 그대로 쓰면 맞다", () => {
    JS_ITEMS.forEach(({ key }) => expect(isSameCode(key.replace(/ +\/\/.*/g, ""), key)).toBe(true));
  });
});
