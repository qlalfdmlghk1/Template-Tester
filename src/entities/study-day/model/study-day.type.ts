export interface StudyTodo {
  id: string;
  text: string;
  done: boolean;
}

/** 그날 얼마나 할지 — 보통 / 약속(집에 온 뒤 남는 만큼) / 가볍게(수요일·피곤한 날) / 쉬기 */
export type DayAvailability = "ok" | "plans" | "light" | "off";

/** 평일에 고를 수 있는 공부 — 틀린 코테 다시 풀기 / CS 오답 / 1분 설명 / 새 코테 */
export const TASK_KINDS = ["retry", "cs", "explain", "new"] as const;

export type TaskKind = (typeof TASK_KINDS)[number];

/** 공부 한 번을 나눈 순서 하나 */
export interface StudyStep {
  label: string;
  minutes: number;
  /** 바로 갈 화면이나 바깥 주소. 없으면 null */
  path: string | null;
  /** 체크했는지 */
  isDone?: boolean;
  /** 처음 계획에서 하기로 한 날. 그날이 오늘이면 적지 않는다 */
  from?: string;
  /** 연습한 면접 질문. 다음에 다른 질문을 고를 때 쓴다 */
  target?: string | null;
  /** 답에 꼭 넣을 것 — 면접 연습에만 있다 */
  hint?: string;
  /** 어떻게 하는지 차례로 */
  guide?: string[];
  /** 대신 해도 되는 것 */
  links?: { label: string; path: string }[];
}

/** 시작 버튼을 눌러 한 공부 한 번 */
export interface StudySession {
  id: string;
  /** 한 공부의 종류. 주말과 가벼운 날은 따로 고르지 않는다 */
  kind: TaskKind | "weekend" | "light";
  label: string;
  /** 다시 푼 오답노트 ID나 설명한 개념 이름 */
  target: string | null;
  /** epoch ms */
  startedAt: number;
  endsAt: number;
  /** 마치기를 누른 시각. 누르지 않아도 endsAt이 지나면 끝난 것으로 본다 */
  endedAt: number | null;
  steps: StudyStep[];
  /** 금요일에 하루 할 일을 마치고 더 한 1시간인지 */
  isFill: boolean;
  /** 금요일에 대신 채운 날 */
  makeupFor: string | null;
}

/** 하루치 공부 다이어리 (문서 ID = `{uid}__{YYYY-MM-DD}`) */
export interface StudyDay {
  dateKey: string;
  todos: StudyTodo[];
  memo: string;
  /** 그날 다시 푼 CS 오답 수 */
  csReviewed: number;
  /** 고르지 않았으면 null (요일 기본값을 따른다) */
  availability: DayAvailability | null;
  /** 연차처럼 달력에 없는 휴일인지. 얼마나 할지(availability)와는 따로 고른다 */
  isHoliday: boolean;
  /** 약속이 있는 날 집에 오는 시각. 0시부터 센 분 (밤 11시 = 1380) */
  homeAt: number | null;
  /** 당일에 보통 날을 가벼운 날로 바꿨는지 (한 주에 한 번) */
  isLightened: boolean;
  /** 예전에 있던 "오늘은 쉬기"를 눌렀는지 */
  isRested: boolean;
  sessions: StudySession[];
  /** 이 날이 속한 주의 약속 체크를 마쳤는지. 월요일 문서에만 적는다 */
  isWeekChecked: boolean;
  /** 이 주에 할 공부 (같은 종류를 여러 번 넣을 수 있다). 월요일 문서에만 적고, 없으면 지난 구성을 따른다 */
  plan: TaskKind[] | null;
  /** 시간이 모자라 이날 계획에서 뺀 코드트리 문제 주소 */
  skippedProblems: string[];
  /** 밀린 학습 가운데 하지 않기로 한 것 */
  droppedSteps: string[];
  /** 지금 진행 중인 학습. 한 번에 하나만 둔다 */
  doingStep: string | null;
}

/** 화면에서 고칠 수 있는 칸 (CS 복습 수는 따로 센다) */
export type StudyDayPatch = Partial<Omit<StudyDay, "dateKey" | "csReviewed">>;

export function createStudyDay(dateKey: string): StudyDay {
  return { dateKey, todos: [], memo: "", csReviewed: 0, availability: null, isHoliday: false, homeAt: null, isLightened: false, isRested: false, sessions: [], isWeekChecked: false, plan: null, skippedProblems: [], droppedSteps: [], doingStep: null };
}
