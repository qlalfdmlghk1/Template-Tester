// SM-2 간격 반복 알고리즘 — 맞힐수록 다음 복습을 뒤로 미룬다

export interface ReviewState {
  easeFactor: number;
  /** 다음 복습까지 일수 */
  interval: number;
  /** 연속으로 맞힌 횟수 */
  repetitions: number;
}

/** SM-2 상수 */
export const DEFAULT_EASE_FACTOR = 2.5;
export const MIN_EASE_FACTOR = 1.3;

/** grade를 0~5 정수로 보정 */
function clampGrade(grade: number): number {
  if (grade < 0) return 0;
  if (grade > 5) return 5;
  return Math.round(grade);
}

/**
 * grade(0~5)로 복습 상태 갱신 (표준 SM-2).
 * - grade < 3(오답): interval=1, repetitions=0으로 리셋
 * - grade >= 3(정답): interval 1 → 6 → round(interval * easeFactor)로 증가
 * - easeFactor는 모든 경우 grade에 따라 조정, 최소 1.3
 * interval 계산은 갱신 전(기존) easeFactor를 사용한다(표준 순서).
 */
export function applySM2(state: ReviewState, grade: number): ReviewState {
  const q = clampGrade(grade);

  let interval: number;
  let repetitions: number;

  if (q < 3) {
    interval = 1;
    repetitions = 0;
  } else {
    if (state.repetitions === 0) {
      interval = 1;
    } else if (state.repetitions === 1) {
      interval = 6;
    } else {
      interval = Math.round(state.interval * state.easeFactor);
    }
    repetitions = state.repetitions + 1;
  }

  const easeFactor = Math.max(
    MIN_EASE_FACTOR,
    state.easeFactor + (0.1 - (5 - q) * (0.08 + (5 - q) * 0.02)),
  );

  return { easeFactor, interval, repetitions };
}
