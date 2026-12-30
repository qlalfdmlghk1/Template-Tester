import { describe, expect, it } from "vitest";
import type { DayPlan } from "./routine";
import { getWeekStacks } from "./weekStack";

const plan = (dateKey: string, status: DayPlan["status"], areas: ("coding" | "cs")[]) => ({ dateKey, status, tasks: areas.map((area) => ({ area, label: area, minutes: 30 })) }) as unknown as DayPlan;
const question = (isDone: boolean) => ({ id: String(isDone), question: null, isDone });

describe("이번 주 블록", () => {
  it("할 일과 이동할 때 볼 질문을 한 블록씩, 한 것부터 쌓는다", () => {
    const [today] = getWeekStacks({ plans: [plan("2026-12-31", "planned", ["coding"])], commuteQuestions: new Map([["2026-12-31", [question(true)]]]) });
    expect(today.blocks.map(({ area, isDone }) => [area, isDone])).toEqual([["interview", true], ["coding", false]]);
    expect(today.isComplete).toBe(false);
  });
  it("질문을 다 봐야 그 블록이 찬다", () => {
    const [day] = getWeekStacks({ plans: [plan("2026-12-30", "done", ["coding"])], commuteQuestions: new Map([["2026-12-30", [question(true), question(false)]]]) });
    expect(day.blocks.map(({ isDone }) => isDone)).toEqual([true, false]);
  });
  it("쉰 날은 비고, 채운 날은 한 블록이 있다", () => {
    const stacks = getWeekStacks({ plans: [plan("2026-12-28", "missed", []), plan("2026-12-29", "madeUp", [])], commuteQuestions: new Map() });
    expect(stacks.map(({ blocks, isRest, isComplete }) => [blocks.length, isRest, isComplete])).toEqual([[0, true, false], [1, false, true]]);
  });
});
