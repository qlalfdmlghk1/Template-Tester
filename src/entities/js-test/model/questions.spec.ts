import { describe, expect, it } from "vitest";
import { SHAPE_COUNT, fixParticles } from "./drillKit";
import { DRILLS } from "./drills";
import { JS_IDS } from "./items";
import { getJsQuestion } from "./questions";
import { buildSource } from "./source";
import type { JsVariant } from "./js-test.type";

const SEEDS = Array.from({ length: 200 }, (_, index) => index * 7919 + 13);

describe("그때그때 만드는 JS 문제", () => {
  it("모든 문법에 문제 모양이 5개씩 있다", () => {
    expect(Object.keys(DRILLS).sort()).toEqual([...JS_IDS].sort());
    Object.values(DRILLS).forEach((shapes) => expect(shapes).toHaveLength(SHAPE_COUNT));
  });

  it("숫자와 글자 뒤의 조사를 맞춘다", () => {
    expect(fixParticles("<b>3를 곱하고 9을(를) 더한</b>")).toBe("<b>3을 곱하고 9를 더한</b>");
    expect(fixParticles("'a'을(를) 6로 나눈 7으로 바꾼")).toBe("'a'를 6으로 나눈 7로 바꾼");
  });

  it("조건을 200번씩 바꿔도 모범 답안이 돌고, 아무 답이나 맞지 않는다", () => {
    const problems = new Set<string>();
    for (const id of JS_IDS) {
      for (let shape = 0; shape < SHAPE_COUNT; shape++) {
        const texts = new Set<string>();
        for (const seed of SEEDS) {
          const variant: JsVariant = `${shape}:${seed}`;
          const question = getJsQuestion(id, variant);
          const { mode, expected, tests = [], inputs = [], outputs = [] } = question;
          texts.add(JSON.stringify([question.question, question.code, tests]));
          if (expected.some((value) => /\bundefined\b|\bNaN\b|함수/.test(value))) problems.add(`${id}/${shape} 이상한 기대 결과: ${expected}`);
          if (mode === "read") continue;
          if (new Set(expected).size === 1) problems.add(`${id}/${shape} 답이 늘 같음: ${expected[0]}`);
          // 받은 값을 그대로 돌려주기만 해도 맞으면 문제가 되지 않는다
          if (mode === "expression" || mode === "statement") {
            const lazy = mode === "expression" ? inputs[0] : "";
            const declared = mode === "statement" && outputs.some((name) => !inputs.includes(name));
            if (!declared) {
              const values = new Function(`${buildSource(question, lazy)}\nreturn runAll();`)().map(({ value }: { value?: string }) => value);
              if (expected.every((value, index) => value === values[index])) problems.add(`${id}/${shape}:${seed} 그대로 내도 맞음`);
            }
          }
        }
        if (texts.size < 2) problems.add(`${id}/${shape} 늘 같은 문제`);
      }
    }
    expect([...problems]).toEqual([]);
  }, 60_000);
});
