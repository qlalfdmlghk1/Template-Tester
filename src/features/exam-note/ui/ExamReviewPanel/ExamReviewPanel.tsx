import { useState } from "react";
import AppButton from "@/shared/ui/atoms/AppButton/AppButton";
import { ActionBar } from "@/shared/ui/molecules/ActionBar";
import { AppTextInput } from "@/shared/ui/atoms/AppTextInput";
import { cn } from "@/shared/lib/cn";
import { isCorrectAnswer } from "@/entities/exam-note/model/answer";
import type { ExamNote } from "@/entities/exam-note/model/exam-note.type";
import type { ReviewOutcome } from "../../model/schedule";
import { getChoiceMark } from "../../model/choiceMark";
import { AnswerExplanation } from "../AnswerExplanation";
import { EmphasizedText } from "../EmphasizedText";

interface ExamReviewPanelProps {
  note: ExamNote;
  isSaving: boolean;
  onFinish: (outcome: ReviewOutcome) => void;
}

/** 한 문제 다시 풀기. 채점한 뒤 얼마나 확실했는지에 따라 다음 날짜가 달라진다 */
export function ExamReviewPanel({ note, isSaving, onFinish }: ExamReviewPanelProps) {
  const [answer, setAnswer] = useState("");
  const [isGraded, setIsGraded] = useState(false);
  const [isAccepted, setIsAccepted] = useState(false);
  const [isSkipped, setIsSkipped] = useState(false);
  const isCorrect = isAccepted || isCorrectAnswer(note, answer);

  return (
    <div className="flex flex-col gap-4">
      <form
        className="p-6 sm:p-8 bg-surface rounded-lg shadow-card"
        onSubmit={(event) => {
          event.preventDefault();
          if (answer.trim()) setIsGraded(true);
        }}
      >
        <p className="text-sm font-semibold text-primary">{note.topic}</p>
        <p className="mt-2 text-xl leading-relaxed font-bold tracking-tight text-text">
          <EmphasizedText text={note.question} />
        </p>

        {note.type === "choice" ? (
          <div role="group" aria-label="보기" className="flex flex-col gap-2 mt-5">
            {note.choices.map((choice, index) => {
              const isSelected = answer === choice;
              const isAnswer = choice === note.answer;

              return (
                <button
                  key={choice}
                  type="button"
                  disabled={isGraded}
                  aria-pressed={isSelected}
                  onClick={() => setAnswer(choice)}
                  className={cn(
                    "flex items-center gap-3 w-full min-h-[56px] px-4 py-3 text-left text-base font-medium rounded-md border-2 transition-colors",
                    !isGraded && (isSelected ? "border-primary bg-brand-soft text-brand-ink" : "border-transparent bg-gray-100 text-text hover:border-primary"),
                    isGraded && isAnswer && "border-green-500 bg-green-50 text-green-700",
                    isGraded && !isAnswer && (isSelected ? "border-error bg-red-50 text-error" : "border-transparent bg-gray-100 text-textSecondary"),
                  )}
                >
                  <span aria-hidden="true" className="opacity-60">{getChoiceMark(index)}</span>
                  {choice}
                </button>
              );
            })}
          </div>
        ) : (
          <AppTextInput
            className="mt-5"
            size="lg"
            aria-label="답"
            autoComplete="off"
            placeholder="답을 입력하세요"
            value={answer}
            disabled={isGraded}
            onChange={(event) => setAnswer(event.target.value)}
          />
        )}

        {isGraded ? (
          <div className="flex flex-col gap-3 mt-5" role="status">
            <p className={cn("text-xl font-bold tracking-tight", isCorrect ? "text-primary" : isSkipped ? "text-text" : "text-error")}>
              {isCorrect ? "정답이에요" : isSkipped ? "괜찮아요, 지금 복습하면 돼요" : "오답이에요"}
            </p>
            <AnswerExplanation note={note} myAnswer={answer} />
          </div>
        ) : (
          <ActionBar className="mt-5">
            <AppButton
              size="lg"
              variant="outline"
              color="gray"
              onClick={() => {
                setAnswer("");
                setIsSkipped(true);
                setIsGraded(true);
              }}
            >
              모르겠어요
            </AppButton>
            <AppButton type="submit" size="lg" disabled={!answer.trim()}>
              채점하기
            </AppButton>
          </ActionBar>
        )}
      </form>

      {isGraded && isCorrect && (
        <div className="grid grid-cols-2 gap-2">
          <AppButton variant="outline" color="gray" size="lg" disabled={isSaving} onClick={() => onFinish("unsure")}>
            아직 헷갈려요
          </AppButton>
          <AppButton size="lg" loading={isSaving} onClick={() => onFinish("sure")}>
            확실히 알아요
          </AppButton>
        </div>
      )}

      {isGraded && !isCorrect && (
        <div className="flex flex-col gap-2">
          <AppButton size="lg" fullWidth loading={isSaving} onClick={() => onFinish("wrong")}>
            내일 다시 풀기
          </AppButton>
          {note.type === "short" && !isSkipped && (
            <AppButton variant="ghost" color="gray" disabled={isSaving} onClick={() => setIsAccepted(true)}>
              표기만 달라요, 정답으로 처리할게요
            </AppButton>
          )}
        </div>
      )}
    </div>
  );
}
