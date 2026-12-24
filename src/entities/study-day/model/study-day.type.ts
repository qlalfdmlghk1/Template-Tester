export interface StudyTodo {
  id: string;
  text: string;
  done: boolean;
}

/** 그날 공부할 수 있는지 — 평소대로 / 30분 늦게 / 어려움 */
export type DayAvailability = "ok" | "late" | "off";

/** 시작 버튼을 눌러 한 공부 한 번 */
export interface StudySession {
  id: string;
  /** 평일 할 일 순서 1~4. 주말은 0 */
  step: number;
  label: string;
  /** 다시 푼 오답노트 ID나 설명한 개념 이름 */
  target: string | null;
  /** epoch ms */
  startedAt: number;
  endsAt: number;
  /** 마치기를 누른 시각. 누르지 않아도 endsAt이 지나면 끝난 것으로 본다 */
  endedAt: number | null;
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
  /** 오늘은 쉬기를 눌렀는지 */
  isRested: boolean;
  sessions: StudySession[];
  /** 이 날이 속한 주의 약속 체크를 마쳤는지. 월요일 문서에만 적는다 */
  isWeekChecked: boolean;
}

/** 화면에서 고칠 수 있는 칸 (CS 복습 수는 따로 센다) */
export type StudyDayPatch = Partial<Omit<StudyDay, "dateKey" | "csReviewed">>;

export function createStudyDay(dateKey: string): StudyDay {
  return { dateKey, todos: [], memo: "", csReviewed: 0, availability: null, isRested: false, sessions: [], isWeekChecked: false };
}
