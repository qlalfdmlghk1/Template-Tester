import type { AnswerView } from "@/entities/interview-answer/model/answerVersion";

/** 질문 하나에서 회사별 답변을 다루는 동작 */
export interface VersionActions {
  onPick: (item: AnswerView, name: string) => void;
  onAdd: (item: AnswerView) => void;
}
