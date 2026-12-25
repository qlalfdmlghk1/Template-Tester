import { describe, it, expect } from "vitest";
import {
  applySM2,
  DEFAULT_EASE_FACTOR,
  MIN_EASE_FACTOR,
} from "./sm2";
import type { ReviewState } from "./sm2";

const initialState: ReviewState = {
  easeFactor: DEFAULT_EASE_FACTOR,
  interval: 0,
  repetitions: 0,
};

describe("applySM2", () => {
  it("첫 정답(repetitions=0)이면 interval=1, repetitions=1", () => {
    const next = applySM2(initialState, 5);
    expect(next.interval).toBe(1);
    expect(next.repetitions).toBe(1);
  });

  it("두 번째 정답(repetitions=1)이면 interval=6", () => {
    const next = applySM2({ ...initialState, repetitions: 1, interval: 1 }, 4);
    expect(next.interval).toBe(6);
    expect(next.repetitions).toBe(2);
  });

  it("세 번째 이상 정답이면 interval = round(interval * easeFactor)", () => {
    const state: ReviewState = { easeFactor: 2.5, interval: 6, repetitions: 2 };
    const next = applySM2(state, 4);
    // interval 계산은 갱신 전 easeFactor(2.5) 사용 → 6 * 2.5 = 15
    expect(next.interval).toBe(15);
    expect(next.repetitions).toBe(3);
  });

  it("연속 정답 시 복습 간격이 실제로 벌어진다", () => {
    let state = initialState;
    const intervals: number[] = [];
    for (let i = 0; i < 5; i++) {
      state = applySM2(state, 5);
      intervals.push(state.interval);
    }
    // 1 → 6 → 그 이후 계속 증가 (단조 증가)
    expect(intervals[0]).toBe(1);
    expect(intervals[1]).toBe(6);
    for (let i = 2; i < intervals.length; i++) {
      expect(intervals[i]).toBeGreaterThan(intervals[i - 1]);
    }
  });

  it("오답(grade<3)이면 interval=1, repetitions=0으로 리셋", () => {
    const state: ReviewState = { easeFactor: 2.5, interval: 15, repetitions: 3 };
    const next = applySM2(state, 2);
    expect(next.interval).toBe(1);
    expect(next.repetitions).toBe(0);
  });

  it("grade=5는 easeFactor를 높이고, 낮은 정답 grade는 낮춘다", () => {
    const up = applySM2(initialState, 5);
    const down = applySM2(initialState, 3);
    expect(up.easeFactor).toBeGreaterThan(DEFAULT_EASE_FACTOR);
    expect(down.easeFactor).toBeLessThan(DEFAULT_EASE_FACTOR);
  });

  it("easeFactor는 최소 1.3 아래로 내려가지 않는다", () => {
    let state: ReviewState = { easeFactor: 1.3, interval: 1, repetitions: 0 };
    // 반복적으로 최저 grade를 줘도 하한 유지
    for (let i = 0; i < 10; i++) {
      state = applySM2(state, 0);
      expect(state.easeFactor).toBeGreaterThanOrEqual(MIN_EASE_FACTOR);
    }
  });

  it("범위를 벗어난 grade는 0~5로 보정된다", () => {
    const tooHigh = applySM2(initialState, 99);
    const tooLow = applySM2(initialState, -5);
    // 99 → 5(정답), -5 → 0(오답)
    expect(tooHigh.repetitions).toBe(1);
    expect(tooLow.repetitions).toBe(0);
    expect(tooLow.interval).toBe(1);
  });
});
