import { describe, expect, it } from "vitest";
import { answerFocus, createJsTest, getFadingIds, startFocus, startRetest, startReview, submitJsAnswer } from "./jsTest";
import { getItemSkills, getRate, getTopicScores, isGoalMet, pickWeakTopics } from "./topicScore";
import type { JsRunKind } from "./jsTest";
import type { JsTest } from "./js-test.type";

const solve = (state: JsTest, kind: JsRunKind, answers: Record<string, boolean>) =>
  Object.entries(answers).reduce((prev, [id, isCorrect]) => submitJsAnswer(prev, kind, id, isCorrect ? "답" : "", { isCorrect, message: "" }, "2027-01-01"), state);
const tested = (answers: Record<string, boolean>, extra: string[] = []): JsTest => {
  const state = solve(createJsTest([...Object.keys(answers), ...extra]), "test", answers);
  return { ...state, test: { ...state.test, isFinished: true } };
};
const train = (state: JsTest, id: string) => [1, 2, 3, 4, 5].reduce((prev) => answerFocus(prev, true, "2027-01-01"), startFocus(state, id));

describe("유형별 실력", () => {
  it("푼 문제만 세고, 비워 낸 것은 틀린 것으로, 안 푼 유형은 null로 본다", () => {
    const scores = getTopicScores(tested({ in1: true, in2: false, ou1: true }, ["in3", "lo1"]));
    expect(scores).toHaveLength(8);
    expect(scores[0].test).toEqual({ correct: 1, solved: 2 });
    expect(getRate(scores[0].test)).toBe(50);
    expect(getRate(scores[2].test)).toBeNull();
    expect(scores[0].now).toEqual(scores[0].test);
  });
  it("목표에 못 미친 유형을 낮은 것부터 셋 고르고, 훈련하면 다음 유형이 올라온다", () => {
    const state = tested({ in1: false, ou1: false, ou2: false, lo1: true, ar1: false, ar2: true, so1: false, so2: true, so3: true });
    const names = (each: JsTest) => pickWeakTopics(getTopicScores(each)).map(({ name, left }) => `${name} ${left}`);
    expect(names(state)).toEqual(["출력·숫자 2", "입력 1", "배열 기본 1"]);
    expect(names(train(state, "in1"))).toEqual(["출력·숫자 2", "배열 기본 1", "정렬 1"]);
  });
  it("80%를 넘으면 다 맞히지 않아도 목표에 닿는다", () => {
    expect([isGoalMet({ correct: 4, solved: 5 }), isGoalMet({ correct: 4, solved: 6 }), isGoalMet({ correct: 0, solved: 0 })]).toEqual([true, false, false]);
  });
});

describe("문법마다 지금 어떤지", () => {
  const skills = (each: JsTest, dateKey = "2027-01-01") => getItemSkills(each, ["in1", "in2", "in3", "in4"], dateKey).map(({ skill }) => skill);
  const state = tested({ in1: true, in2: false, in3: false });

  it("훈련이나 재시험에서 맞히면 아는 것이 되고, 안 푼 것은 따로 둔다", () => {
    expect(skills(train(state, "in2"))).toEqual(["known", "known", "wrong", "unsolved"]);
    expect(skills(solve(startRetest(state), "retest", { in2: false, in3: true }))).toEqual(["known", "wrong", "known", "unsolved"]);
  });
  it("다시 볼 때가 되면 흐려지고, 다시 맞히면 돌아오고, 틀리면 비워진다", () => {
    expect(skills(state, "2027-01-03")[0]).toBe("known");
    expect(skills(state, "2027-01-04")[0]).toBe("fading");
    const review = (isCorrect: boolean) => submitJsAnswer(startReview(state, getFadingIds(state, ["in1", "in2"], "2027-01-04")), "review", "in1", "답", { isCorrect, message: "" }, "2027-01-04");
    expect(review(true).review!.ids).toEqual(["in1"]);
    expect(skills(review(true), "2027-01-10")[0]).toBe("known");
    expect(skills(review(true), "2027-01-11")[0]).toBe("fading");
    expect(skills(review(false), "2027-01-04")[0]).toBe("wrong");
    expect(getTopicScores(review(false))[0]).toMatchObject({ test: { correct: 1 }, now: { correct: 0 } });
  });
  it("맞혔어도 헷갈렸으면 아직 아는 것이 아니다", () => {
    expect(skills({ ...state, flags: ["in1"], stats: {} })[0]).toBe("wrong");
  });
});
