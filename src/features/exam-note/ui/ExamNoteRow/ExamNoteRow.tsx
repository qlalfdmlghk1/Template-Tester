import { useState } from "react";
import AppIcon from "@/shared/ui/atoms/AppIcon/AppIcon";
import { cn } from "@/shared/lib/cn";
import type { ExamNote } from "@/entities/exam-note/model/exam-note.type";
import { getChoiceMark } from "../../model/choiceMark";
import { isLearned } from "../../model/schedule";
import { AnswerExplanation } from "../AnswerExplanation";
import { EmphasizedText } from "../EmphasizedText";

interface ExamNoteRowProps {
  note: ExamNote;
  onDelete: () => void;
}

function getStatus(note: ExamNote) {
  if (isLearned(note)) return { label: "학습 완료", mark: "✓", className: "bg-brand-soft text-brand-ink" };
  return note.reason === "wrong"
    ? { label: "오답", mark: "✕", className: "bg-red-50 text-red-600" }
    : { label: "헷갈림", mark: "?", className: "bg-yellow-100 text-yellow-700" };
}

/** 오답 한 줄. 누르면 보기가 펼쳐지고, 정답은 한 번 더 눌러야 보인다 — 보기 전에 떠올려 보게 */
export function ExamNoteRow({ note, onDelete }: ExamNoteRowProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [isAnswerShown, setIsAnswerShown] = useState(false);
  const status = getStatus(note);

  return (
    <li>
      <button
        type="button"
        aria-expanded={isOpen}
        onClick={() => {
          setIsOpen(!isOpen);
          setIsAnswerShown(false);
        }}
        className="flex items-start gap-3.5 w-full px-5 py-4 text-left hover:bg-gray-50 transition-colors"
      >
        <span
          className={cn(
            "flex items-center justify-center shrink-0 w-10 h-10 rounded-full text-base font-bold",
            status.className,
          )}
        >
          <span aria-hidden="true">{status.mark}</span>
          <span className="sr-only">{status.label}</span>
        </span>
        <span className="flex-1 min-w-0">
          <span className={cn("block text-base leading-snug font-semibold text-text", !isOpen && "line-clamp-2")}>
            <EmphasizedText text={note.question} />
          </span>
          <span className="block mt-1 text-sm text-textSecondary truncate">
            {note.topic} · {note.examTitle}
          </span>
        </span>
        <span className={cn("shrink-0 mt-2.5 text-gray-400 transition-transform", isOpen && "rotate-180")}>
          <AppIcon name="chevron-down" size={18} />
        </span>
      </button>

      {isOpen && (
        <div className="flex flex-col gap-3 px-5 pb-5 sm:pl-[74px]">
          {note.choices.length > 0 && (
            <ol className="flex flex-col gap-1.5 text-[15px] leading-relaxed text-text list-none">
              {note.choices.map((choice, index) => (
                <li key={choice} className="flex gap-2">
                  <span className="text-textSecondary">{getChoiceMark(index)}</span>
                  {choice}
                </li>
              ))}
            </ol>
          )}
          {isAnswerShown ? (
            <AnswerExplanation note={note} myAnswer={note.myAnswer} />
          ) : (
            <button
              type="button"
              onClick={() => setIsAnswerShown(true)}
              className="w-full min-h-[48px] text-[15px] font-semibold rounded-md bg-brand-soft text-brand-ink hover:opacity-80 transition-opacity"
            >
              정답 보기
            </button>
          )}
          <button
            type="button"
            onClick={onDelete}
            className="self-end min-h-[32px] px-1 text-sm text-textSecondary hover:text-error transition-colors"
          >
            삭제
          </button>
        </div>
      )}
    </li>
  );
}
