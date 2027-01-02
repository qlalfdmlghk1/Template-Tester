import type { Highlight } from "@/entities/interview-answer/model/highlight";
import type { AnswerView } from "@/entities/interview-answer/model/answerVersion";

/** 답변 하나를 보면서 하는 동작 */
export interface VersionActions {
  onPick: (item: AnswerView, name: string) => void;
  onAdd: (item: AnswerView) => void;
  /** 형광펜을 칠하거나 지운다. 저장하지 못하면 던진다 */
  onHighlight: (item: AnswerView, highlights: Highlight[]) => Promise<void>;
}
