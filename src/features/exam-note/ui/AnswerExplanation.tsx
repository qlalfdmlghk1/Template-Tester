import type { ExamNote } from "@/entities/exam-note/model/exam-note.type";
import { getChoiceMark } from "../model/choiceMark";
import { EmphasizedText } from "./EmphasizedText";

function withMark(note: ExamNote, answer: string): string {
  const index = note.choices.indexOf(answer);
  return index < 0 ? answer : `${getChoiceMark(index)} ${answer}`;
}

/** 정답과 해설. 보기가 있으면 번호를 함께 적는다 (해설이 ②처럼 번호로 가리킨다) */
export function AnswerExplanation({ note, myAnswer }: { note: ExamNote; myAnswer: string }) {
  return (
    <div className="flex flex-col gap-1.5 p-4 text-sm leading-relaxed bg-background rounded-md">
      <p className="text-text">
        <span className="font-semibold text-primary">정답</span> {withMark(note, note.answer)}
      </p>
      <p className="text-textSecondary">내 답 {myAnswer ? withMark(note, myAnswer) : "쓰지 않음"}</p>
      {note.explanation && (
        <p className="pt-1.5 text-text whitespace-pre-wrap">
          <EmphasizedText text={note.explanation} />
        </p>
      )}
    </div>
  );
}
