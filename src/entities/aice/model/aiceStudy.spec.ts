import { describe, expect, it } from "vitest";
import { AICE_IDS, AICE_ITEMS, AICE_TOPICS } from "./items";
import { EMPTY_AICE, getAiceDetail, getDueIds, getLearnedCount, getTodayIds, missCard, writeCard } from "./aiceStudy";
import type { AiceStudy } from "./aiceStudy";

const DAY = "2027-01-02";
const write = (ids: string[], dateKey = DAY, state: AiceStudy = EMPTY_AICE) => ids.reduce((prev, id) => writeCard(prev, id, dateKey), state);

describe("AICE 코드 외우기", () => {
  it("번호가 겹치지 않고, 주제 순서대로 있다", () => {
    expect(new Set(AICE_IDS).size).toBe(AICE_ITEMS.length);
    const topics = AICE_ITEMS.map(({ topic }) => topic);
    expect(topics).toEqual([...topics].sort((a, b) => a - b));
    expect(new Set(topics).size).toBe(AICE_TOPICS.length);
  });
  it("하루에 새 코드를 세 개씩 주고, 다 하면 더 하겠다고 할 때만 준다", () => {
    expect(getTodayIds(null, DAY)).toEqual(AICE_IDS.slice(0, 3));
    const done = write(AICE_IDS.slice(0, 3));
    expect(getTodayIds(done, DAY)).toEqual([]);
    expect(getTodayIds(done, DAY, 3)).toEqual(AICE_IDS.slice(3, 6));
    expect(getLearnedCount(done)).toBe(3);
  });
  it("다음 날 다시 보고, 맞힐수록 늦게 나온다", () => {
    const first = write(["sp1"]);
    expect(getDueIds(first, DAY)).toEqual([]);
    expect(getDueIds(first, "2027-01-03")).toEqual(["sp1"]);
    const second = write(["sp1"], "2027-01-03", first);
    expect(getDueIds(second, "2027-01-07")).toEqual([]);
    expect(getDueIds(second, "2027-01-08")).toEqual(["sp1"]);
  });
  it("외웠던 것을 틀리면 처음처럼 자주 나온다", () => {
    const twice = write(["sp1"], "2027-01-03", write(["sp1"]));
    const again = write(["sp1"], "2027-01-08", missCard(twice, "sp1", "2027-01-08"));
    expect(again.cards.sp1.streak).toBe(1);
  });
  it("같은 날 여러 번 써도 한 번으로 친다", () => {
    expect(write(["sp1", "sp1"]).log[DAY]).toEqual(["sp1"]);
  });
  it("그날 할 것은 하는 동안 바뀌지 않는다", () => {
    expect(getAiceDetail(null, DAY)).toBe("학습 데이터 나누기 3개");
    expect(getAiceDetail(write(["sp1"]), DAY)).toBe("학습 데이터 나누기 3개");
    expect(getAiceDetail(write(AICE_IDS.slice(0, 6)), DAY)).toBe("학습 데이터 나누기 3개");
    expect(getAiceDetail(write(AICE_IDS, "2027-02-13"), "2027-02-14")).toBe("복습 4개");
  });
});
