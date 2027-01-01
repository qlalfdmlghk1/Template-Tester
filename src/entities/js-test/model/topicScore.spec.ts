import { describe, expect, it } from "vitest";
import { answerFocus, createJsTest, startFocus, startRetest, submitJsAnswer } from "./jsTest";
import { getItemSkills, getRate, getTopicScores, pickTopics } from "./topicScore";
import type { JsRunKind } from "./jsTest";
import type { JsTest } from "./js-test.type";

const solve = (state: JsTest, kind: JsRunKind, answers: Record<string, boolean>) =>
  Object.entries(answers).reduce((prev, [id, isCorrect]) => submitJsAnswer(prev, kind, id, isCorrect ? "답" : "", { isCorrect, message: "" }, "2027-01-01"), state);
const tested = (answers: Record<string, boolean>, extra: string[] = []): JsTest => {
  const state = solve(createJsTest([...Object.keys(answers), ...extra]), "test", answers);
  return { ...state, test: { ...state.test, isFinished: true } };
};

describe("유형별 실력", () => {
  it("푼 문제만 세고, 비워 낸 것은 틀린 것으로, 안 푼 유형은 null로 본다", () => {
    const scores = getTopicScores(tested({ in1: true, in2: false, ou1: true }, ["in3", "lo1"]));
    expect(scores).toHaveLength(8);
    expect(scores[0].test).toEqual({ correct: 1, solved: 2 });
    expect(getRate(scores[0].test)).toBe(50);
    expect(getRate(scores[2].test)).toBeNull();
    expect(scores.every(({ retest }) => retest.solved === 0)).toBe(true);
  });
  it("재시험을 푼 유형은 재시험으로 강점과 약점을 고른다", () => {
    const state = tested({ in1: false, ou1: false, ou2: true, lo1: true, ar1: false, ar2: false, ar3: true, so1: true });
    const before = pickTopics(getTopicScores(state));
    expect(before.weak.map(({ name, rate }) => [name, rate])).toEqual([["입력", 0], ["배열 기본", 33]]);
    const after = pickTopics(getTopicScores(solve(startRetest(state), "retest", { in1: true })));
    expect(after.weak.map(({ name }) => name)).toEqual(["배열 기본", "출력·숫자"]);
    expect(after.strong).toHaveLength(2);
    expect(after.strong.every(({ rate }) => rate === 100)).toBe(true);
  });
  it("다 맞히면 약점이 없다", () => {
    expect(pickTopics(getTopicScores(tested({ in1: true }))).weak).toEqual([]);
  });
});

describe("문법마다 어디까지 왔는지", () => {
  it("맞힌 것, 훈련에서 맞힌 것, 아직 못 맞힌 것, 안 푼 것을 나눈다", () => {
    const state = tested({ in1: true, in2: false, in3: false });
    const trained = [1, 2, 3, 4, 5].reduce((prev) => answerFocus(prev, true, "2027-01-01"), startFocus(state, "in2"));
    const skills = (each: JsTest) => getItemSkills(each, ["in1", "in2", "in3", "in4"]).map(({ skill }) => skill);
    expect(skills(trained)).toEqual(["correct", "trained", "wrong", "unsolved"]);
    expect(skills(solve(startRetest(state), "retest", { in2: false, in3: true }))).toEqual(["correct", "wrong", "correct", "unsolved"]);
  });
});
