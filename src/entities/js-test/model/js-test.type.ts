/** 답을 쓰는 방식 — 식 하나 / 문장 / 함수 안쪽 / 출력하기 / 출력 결과 읽기 */
export type JsMode = "expression" | "statement" | "body" | "print" | "read";

/** 같은 문법을 묻는 문제 중 하나. 진단은 정해진 a와 b, 나머지는 "모양:씨앗"으로 그때그때 만든다 */
export type JsVariant = "a" | "b" | `${number}:${number}`;

export interface JsQuestion {
  mode: JsMode;
  /** 강조할 곳을 <b>로 감싼 문제 */
  question: string;
  /** 답에서 쓸 변수 이름. 첫 이름이 input이면 표준 입력으로 준다 */
  inputs?: string[];
  /** statement에서 만들어야 하는 변수 이름 */
  outputs?: string[];
  /** read에서 읽을 코드 */
  code?: string;
  /** 채점할 때 넣는 값. {$m}은 Map, {$s}는 Set으로 바꿔 넣는다 */
  tests?: unknown[][];
  expected: string[];
  answer: string;
  /** 원본 배열이 어떻게 남았는지도 채점하는지 */
  showsInput?: boolean;
  /** 결과를 한 번 더 바꿔 보고 채점하는 코드 */
  after?: string;
  /** 기대 결과를 말로 풀어 쓴 것 */
  expectedText?: string;
}

export interface JsItem {
  id: string;
  topic: number;
  /** 외울 줄 */
  key: string;
  python: string;
  tip: string;
  /** 서로 반대라 헷갈리는 코드를 나란히 */
  pairs?: { label: string; code: string }[];
  a: JsQuestion;
  b: JsQuestion;
}

export interface JsResult {
  isCorrect: boolean;
  /** 틀린 까닭. 맞았으면 빈 글자 */
  message: string;
}

/** 시험 한 번 */
export interface JsRun {
  ids: string[];
  /** 문제마다 낼 것. 없으면 a */
  variants: Record<string, JsVariant>;
  answers: Record<string, string>;
  results: Record<string, JsResult>;
  isFinished: boolean;
}

export interface JsHistory {
  dateKey: string;
  kind: "test" | "retest";
  correct: number;
  total: number;
}

export interface JsStat {
  /** 이어서 맞힌 횟수 */
  streak: number;
  seenOn: string;
  variant: JsVariant;
  /** 다 외우기 전까지 틀린 횟수. 이어서 두 번 맞히면 0이 된다 */
  misses?: number;
  /** 집중 훈련을 마치고 다음 날 확인할 차례인지 */
  isChecking?: boolean;
}

/** 외울 줄 따라 쓰기 → 안 보고 쓰기 → 바뀌는 문제를 이어서 맞히기 */
export type JsFocusPhase = "copy" | "recall" | "solve";

/** 하고 있는 집중 훈련 */
export interface JsFocus {
  id: string;
  phase: JsFocusPhase;
  /** solve에서 이어서 맞힌 횟수 */
  streak: number;
  variant: JsVariant;
  /** 유형을 골라 이어서 하는 훈련이면 그 유형의 문법들. 하나를 마치면 다음 것으로 넘어간다 */
  queue?: string[];
}

/** 하루치 점검을 마친 기록. 시작을 누르지 않아도 공부한 날로 남긴다 */
export interface JsLog {
  dateKey: string;
  stage: "test" | "note" | "retest";
  detail?: string;
}

/** JS 문법 점검의 모든 기록. 계정마다 하나 */
export interface JsTest {
  test: JsRun;
  /** 헷갈린다고 표시한 문제 */
  flags: string[];
  /** 약점 노트에서 안 보고 다시 쓴 문제 */
  passedNotes: string[];
  /** 진단을 마친 뒤에 더해져 따로 푼 문법. 이미 나눈 날짜가 밀리지 않게 구분한다 */
  addedIds?: string[];
  /** 문제마다 가장 최근 재시험을 맞혔는지. 재시험을 다시 보면 앞의 것이 지워져 따로 남긴다 */
  retested?: Record<string, boolean>;
  /** 나중에 다시 보려고 표시한 문법. 이미 외운 것도 표시할 수 있다. 집중 훈련에 먼저 나온다 */
  hardIds?: string[];
  /** 외운 날. 예전 기록에는 없다 */
  passedOn?: Record<string, string>;
  log?: JsLog[];
  retest: JsRun | null;
  /** 이번 점검의 재시험까지 마쳤는지 */
  isCompleted: boolean;
  warmup: (JsRun & { dateKey: string }) | null;
  /** 잊을 때가 된 문법을 다시 보는 중 */
  review?: JsRun | null;
  focus?: JsFocus | null;
  /** 집중 훈련을 마친 날과 개수 */
  focusDone?: { dateKey: string; count: number };
  stats: Record<string, JsStat>;
  history: JsHistory[];
}
