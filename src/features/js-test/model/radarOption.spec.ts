import { describe, expect, it } from "vitest";
import type { TopicScore } from "@/entities/js-test/model/topicScore";
import { getAxisName, getShape, getTopicAt } from "./radarOption";

const score = (topic: number, correct: number, solved: number): TopicScore => ({ topic, name: `유형${topic}`, test: { correct, solved }, retest: { correct: 0, solved: 0 } });
const pick = ({ test }: TopicScore) => test;

describe("유형별 레이더", () => {
  it("누른 곳이 어느 유형 쪽인지 안다", () => {
    const at = (dx: number, dy: number) => getTopicAt(48 * 4 + dx, 155 + dy, 400, 310, 8);
    expect([at(0, -90), at(70, -70), at(100, 5), at(0, 90), at(-90, 0), at(-70, -70), at(-10, -90)]).toEqual([0, 1, 2, 4, 6, 7, 0]);
    expect([at(3, 3), at(-250, 0)]).toEqual([null, null]);
  });
  it("안 푼 유형은 0%로 찍지 않고 건너뛰고, 도형은 처음 점으로 돌아온다", () => {
    const { points, isShape } = getShape([score(0, 1, 2), score(1, 0, 0), score(2, 0, 4), score(3, 3, 3)], pick);
    expect(isShape).toBe(true);
    expect(points).toEqual([[50, 0], [0, 180], [100, 270], [50, 0]]);
  });
  it("푼 유형이 3개보다 적으면 점만 찍는다", () => {
    expect(getShape([score(0, 1, 2), score(1, 0, 0), score(2, 0, 4), score(3, 0, 0)], pick)).toEqual({ points: [[50, 0], [0, 180]], isShape: false });
  });
  it("이름 아래에 맞힌 수/푼 수를 적고, 안 풀었으면 그렇게 적는다", () => {
    expect(getAxisName({ ...score(1, 3, 6), retest: { correct: 2, solved: 3 } })).toBe("{name|유형1}\n{test|3/6}{test|  }{retest|2/3}");
    expect(getAxisName(score(1, 0, 0))).toBe("{name|유형1}\n{test|아직 안 풂}");
    expect(getAxisName({ ...score(2, 1, 1), name: "조건·반복·함수" })).toContain("{name|조건·반복·}\n{name|함수}");
  });
});
