import { useState } from "react";
import AppButton from "@/shared/ui/atoms/AppButton/AppButton";
import AppSelect from "@/shared/ui/atoms/AppSelect/AppSelect";
import { AppCheckbox } from "@/shared/ui/atoms/AppCheckbox";
import { AppDatePicker } from "@/shared/ui/atoms/AppDatePicker";
import { AppTextarea } from "@/shared/ui/atoms/AppTextarea";
import { AppTextInput } from "@/shared/ui/atoms/AppTextInput";
import { AppModal } from "@/shared/ui/molecules/AppModal";
import { INTERVIEW_ROUNDS, cleanInterviewReview, createInterviewQuestion } from "@/entities/company/model/interview";
import type { InterviewQuestion, InterviewReview, InterviewRound } from "@/entities/company/model/interview";

const FORM_ID = "interview-review-form";

interface InterviewFormDialogProps {
  companyName: string;
  initial: InterviewReview;
  isNew: boolean;
  isSaving: boolean;
  onSave: (review: InterviewReview) => void;
  onClose: () => void;
}

export function InterviewFormDialog({ companyName, initial, isNew, isSaving, onSave, onClose }: InterviewFormDialogProps) {
  const [form, setForm] = useState(initial);
  const cleaned = cleanInterviewReview(form);

  const editQuestion = (id: string, patch: Partial<InterviewQuestion>) =>
    setForm((prev) => ({ ...prev, questions: prev.questions.map((item) => (item.id === id ? { ...item, ...patch } : item)) }));

  return (
    <AppModal
      title={isNew ? "면접 후기 쓰기" : "면접 후기 고치기"}
      description={companyName}
      onClose={onClose}
      // 길게 쓴 내용이 바깥을 잘못 눌러 사라지지 않게 한다
      closeOnOverlay={false}
      busy={isSaving}
      formId={FORM_ID}
      onSubmit={() => cleaned && onSave(cleaned)}
      bodyClassName="gap-5"
      footer={
        <>
          <AppButton variant="outline" color="gray" onClick={onClose} disabled={isSaving}>
            취소
          </AppButton>
          <AppButton type="submit" form={FORM_ID} disabled={!cleaned} loading={isSaving}>
            저장
          </AppButton>
        </>
      }
    >
      <div className="grid grid-cols-2 gap-3">
        <AppSelect
          ariaLabel="면접 단계"
          portal
          options={INTERVIEW_ROUNDS.map((round) => ({ value: round, label: round }))}
          value={form.round}
          onChange={(round) => setForm((prev) => ({ ...prev, round: round as InterviewRound }))}
        />
        <AppDatePicker
          ariaLabel="면접 날짜"
          portal
          align="end"
          value={form.dateKey}
          onChange={(dateKey) => dateKey && setForm((prev) => ({ ...prev, dateKey }))}
        />
      </div>

      {form.questions.map((item, index) => (
        <div key={item.id} role="group" aria-label={`질문 ${index + 1}`} className="flex flex-col gap-2 p-4 rounded-md bg-gray-50 border border-border">
          <div className="flex items-center justify-between min-h-[32px]">
            <p className="text-sm font-semibold text-text">질문 {index + 1}</p>
            {form.questions.length > 1 && (
              <AppButton
                variant="ghost"
                color="gray"
                size="sm"
                className="-mr-2"
                aria-label={`질문 ${index + 1} 빼기`}
                onClick={() => setForm((prev) => ({ ...prev, questions: prev.questions.filter(({ id }) => id !== item.id) }))}
              >
                빼기
              </AppButton>
            )}
          </div>
          <AppTextInput
            aria-label={`받은 질문 ${index + 1}`}
            placeholder="받은 질문"
            maxLength={300}
            value={item.question}
            onChange={(event) => editQuestion(item.id, { question: event.target.value })}
          />
          <AppTextarea
            aria-label={`내가 한 답 ${index + 1}`}
            placeholder="내가 한 답 (기억나는 만큼만)"
            rows={2}
            maxLength={2000}
            value={item.answer}
            onChange={(event) => editQuestion(item.id, { answer: event.target.value })}
          />
          <AppCheckbox
            label="다시 연습하기"
            description="Daily 할 일에 나와요"
            checked={item.isPracticing}
            onChange={(event) => editQuestion(item.id, { isPracticing: event.target.checked })}
          />
        </div>
      ))}

      <AppButton
        variant="outline"
        color="gray"
        fullWidth
        onClick={() => setForm((prev) => ({ ...prev, questions: [...prev.questions, createInterviewQuestion()] }))}
      >
        + 질문 더하기
      </AppButton>

      <AppTextarea
        label="아쉬웠던 점"
        placeholder="다음 면접에서 바꿔 볼 것"
        rows={3}
        maxLength={2000}
        value={form.regret}
        onChange={(event) => setForm((prev) => ({ ...prev, regret: event.target.value }))}
      />
    </AppModal>
  );
}
