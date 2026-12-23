import { useState } from "react";
import AppButton from "@/shared/ui/atoms/AppButton/AppButton";
import AppChip from "@/shared/ui/atoms/AppChip/AppChip";
import AppIcon from "@/shared/ui/atoms/AppIcon/AppIcon";
import type { ExamNote } from "@/entities/exam-note/model/exam-note.type";
import { isDue, isLearned } from "../../model/schedule";
import { getChoiceMark } from "../../model/choiceMark";
import { AnswerExplanation } from "../AnswerExplanation";
import { EmphasizedText } from "../EmphasizedText";

interface ExamNoteCardProps {
  note: ExamNote;
  todayKey: string;
  onDelete: () => void;
}

function getScheduleLabel(note: ExamNote, todayKey: string): string {
  if (isDue(note, todayKey)) return "오늘 다시 풀기";
  const [, month, day] = note.nextReviewDate.split("-").map(Number);
  return `${month}월 ${day}일에 다시`;
}

/** 오답 한 문제. 답은 접어 둔다 — 보기 전에 떠올려 보게 */
export function ExamNoteCard({ note, todayKey, onDelete }: ExamNoteCardProps) {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <li className="p-4 sm:p-5 bg-surface border border-border rounded-lg shadow-card">
      <div className="flex flex-wrap items-center gap-1.5">
        {isLearned(note) ? (
          <AppChip variant="success">익힘</AppChip>
        ) : (
          <AppChip variant={note.reason === "wrong" ? "error" : "warning"}>
            {note.reason === "wrong" ? "틀림" : "헷갈림"}
          </AppChip>
        )}
        <AppChip variant="primary">{note.topic}</AppChip>
        <span className="ml-auto text-xs text-textSecondary">{getScheduleLabel(note, todayKey)}</span>
      </div>

      <p className="mt-3 text-base leading-relaxed font-medium text-text">
        <EmphasizedText text={note.question} />
      </p>

      {note.choices.length > 0 && (
        <ol className="flex flex-col gap-1 mt-2 text-sm leading-relaxed text-textSecondary list-none">
          {note.choices.map((choice, index) => (
            <li key={choice}>
              {getChoiceMark(index)} {choice}
            </li>
          ))}
        </ol>
      )}

      {isOpen && (
        <div className="mt-3">
          <AnswerExplanation note={note} myAnswer={note.myAnswer} />
        </div>
      )}

      <div className="flex items-center gap-2 mt-3 pt-3 border-t border-border">
        <span className="flex-1 min-w-0 text-xs text-textSecondary truncate">{note.examTitle}</span>
        <AppButton variant="ghost" size="sm" aria-expanded={isOpen} onClick={() => setIsOpen(!isOpen)}>
          {isOpen ? "정답 가리기" : "정답 보기"}
        </AppButton>
        <button
          type="button"
          aria-label="문제 삭제"
          onClick={onDelete}
          className="p-2 -mr-2 text-textSecondary hover:text-error transition-colors"
        >
          <AppIcon name="trash" size={16} />
        </button>
      </div>
    </li>
  );
}
