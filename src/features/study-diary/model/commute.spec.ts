import { describe, expect, it } from "vitest";
import { getWeek } from "@/shared/lib/date";
import { createStudyDay } from "@/entities/study-day/model/study-day.type";
import type { StudyDay } from "@/entities/study-day/model/study-day.type";
import { getCommuteQuestions, getReviewTarget } from "./commute";

const week = getWeek("2027-01-11");
const [MON, TUE, WED, THU, FRI] = week;
const make = (reviewed: Record<string, string> = {}) => ["a", "b", "c", "d"].map((id) => ({ id, question: `${id}?`, reviewedOn: reviewed[id] ?? null }));
const toDays = (patches: Record<string, Partial<StudyDay>> = {}) => new Map(Object.entries(patches).map(([key, patch]) => [key, { ...createStudyDay(key), ...patch }]));
const place = (todayKey: string, reviewed?: Record<string, string>, patches?: Record<string, Partial<StudyDay>>, target = week) => {
  const answers = make(reviewed);
  const byDate = getCommuteQuestions({ week: target, days: toDays(patches), todayKey, answers, weekly: answers });
  return Object.fromEntries([...byDate].map(([key, items]) => [key, items.map(({ id, isDone }) => (isDone ? `${id}✓` : id)).join()]));
};

describe("이동할 때 볼 면접 질문", () => {
  it("월요일부터 하루에 하나씩 놓는다", () => {
    expect(place(MON)).toEqual({ [MON]: "a", [TUE]: "b", [WED]: "c", [THU]: "d" });
  });
  it("본 것은 본 날에 두고 못 본 것은 다음 날로 넘긴다", () => {
    expect(place(MON, { a: MON })).toEqual({ [MON]: "a✓", [TUE]: "b", [WED]: "c", [THU]: "d" });
    expect(place(WED, { a: MON })).toEqual({ [MON]: "a✓", [WED]: "b", [THU]: "c", [FRI]: "d" });
  });
  it("남은 날이 모자라면 모아서 보여준다", () => {
    expect(place(FRI, { a: MON })).toEqual({ [MON]: "a✓", [FRI]: "b,c,d" });
    expect(place(FRI, { a: MON, b: FRI })).toEqual({ [MON]: "a✓", [FRI]: "b✓,c,d" });
  });
  it("하나를 봐도 오늘 볼 수는 그대로다", () => {
    expect(place(THU)).toEqual({ [THU]: "a,c", [FRI]: "b,d" });
    expect(place(THU, { a: THU })).toEqual({ [THU]: "a✓,c", [FRI]: "b,d" });
    expect(place(THU, { a: THU, c: THU })).toEqual({ [THU]: "a✓,c✓", [FRI]: "b,d" });
    expect(place(THU, { b: THU, d: THU })).toEqual({ [THU]: "b✓,d✓", [FRI]: "a,c" });
  });
  it("오늘까지 읽을 수는 오늘 볼 질문까지 센다", () => {
    const count = (todayKey: string, reviewed?: Record<string, string>) => {
      const answers = make(reviewed);
      return getReviewTarget(getCommuteQuestions({ week, days: new Map(), todayKey, answers, weekly: answers }), todayKey, answers.length);
    };
    expect([count(MON), count(THU), count(THU, { a: THU }), count(FRI), count("2027-01-16")]).toEqual([1, 2, 2, 4, 4]);
  });
  it("휴일과 쉬는 날은 건너뛰고, 약속 때문에 늦는 날에는 본다", () => {
    expect(place(MON, {}, { [MON]: { isHoliday: true }, [TUE]: { availability: "off" }, [WED]: { availability: "plans", homeAt: 24 * 60 } })).toEqual({ [WED]: "a,d", [THU]: "b", [FRI]: "c" });
    expect(place("2027-01-16")).toEqual({});
  });
  it("다음 주는 질문을 정하지 않고, 지난주는 본 것만 남긴다", () => {
    const next = getWeek("2027-01-18");
    const answers = make({ a: MON });
    const byDate = getCommuteQuestions({ week: next, days: new Map(), todayKey: MON, answers, weekly: answers });
    expect([...byDate.values()].flat().map(({ question }) => question)).toEqual([null, null, null, null]);
    expect(place("2027-01-18", { a: MON })).toEqual({ [MON]: "a✓" });
  });
});
