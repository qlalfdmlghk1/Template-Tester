export interface StudyTodo {
  id: string;
  text: string;
  done: boolean;
}

/** 하루치 공부 다이어리 (문서 ID = `{uid}__{YYYY-MM-DD}`) */
export interface StudyDay {
  dateKey: string;
  todos: StudyTodo[];
  memo: string;
  /** 그날 다시 푼 CS 오답 수 */
  csReviewed: number;
}
