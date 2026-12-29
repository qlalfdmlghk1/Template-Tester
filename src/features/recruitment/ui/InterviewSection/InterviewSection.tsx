import { useState } from "react";
import AppButton from "@/shared/ui/atoms/AppButton/AppButton";
import { AppDatePicker } from "@/shared/ui/atoms/AppDatePicker";
import { AppConfirmDialog } from "@/shared/ui/molecules/AppConfirmDialog";
import { useToast } from "@/shared/ui/molecules/AppToast";
import { cn } from "@/shared/lib/cn";
import { getTodayKey, parseDateKey } from "@/shared/lib/date";
import type { Company } from "@/entities/company/model/company.type";
import { createInterviewReview, upsertInterview } from "@/entities/company/model/interview";
import type { InterviewReview } from "@/entities/company/model/interview";
import { InterviewFormDialog } from "../InterviewFormDialog/InterviewFormDialog";

interface InterviewSectionProps {
  company: Company;
  onSave: (interviews: InterviewReview[]) => Promise<void>;
  /** 잡힌 면접 날짜를 저장한다. 지우면 undefined */
  onSchedule: (dateKey: string | undefined) => Promise<void>;
}

function formatDate(dateKey: string): string {
  const { year, month, day } = parseDateKey(dateKey);
  return `${year}년 ${month}월 ${day}일`;
}

/** 기업 화면의 면접 후기 — 받은 질문과 답을 남기고, 못 한 질문은 Daily로 보낸다 */
export function InterviewSection({ company, onSave, onSchedule }: InterviewSectionProps) {
  const { showToast } = useToast();
  const [editing, setEditing] = useState<InterviewReview | null>(null);
  const [removing, setRemoving] = useState<InterviewReview | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const reviews = company.interviews ?? [];

  const save = async (next: InterviewReview[]) => {
    setIsSaving(true);
    try {
      await onSave(next);
      setEditing(null);
      setRemoving(null);
    } catch {
      // 원인은 저장 함수가 남긴다. 창을 닫지 않아 쓴 내용은 그대로다
      showToast("저장하지 못했어요. 잠시 후 다시 시도해 주세요.", "error");
    } finally {
      setIsSaving(false);
    }
  };

  const schedule = async (dateKey: string) => {
    try {
      await onSchedule(dateKey || undefined);
      showToast(dateKey ? "면접에서 회사별 답변이 먼저 나와요." : "면접 날짜를 지웠어요.", "success");
    } catch {
      showToast("저장하지 못했어요. 잠시 후 다시 시도해 주세요.", "error");
    }
  };

  const togglePractice = (review: InterviewReview, questionId: string) =>
    save(
      upsertInterview(reviews, {
        ...review,
        questions: review.questions.map((item) => (item.id === questionId ? { ...item, isPracticing: !item.isPracticing } : item)),
      }),
    );

  return (
    <section aria-label="면접 후기" className="p-5 md:p-6 bg-surface rounded-lg shadow-card">
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3 mb-5 pb-5 border-b border-border">
        <div className="min-w-0">
          <h3 id="next-interview" className="text-lg font-bold text-text">
            면접 날짜
          </h3>
          <p className="mt-1 text-sm text-textSecondary">잡히면 적어 두세요. 자기소개처럼 회사마다 다른 답변을 먼저 연습해요.</p>
        </div>
        <AppDatePicker className="w-full sm:w-56" ariaLabelledby="next-interview" placeholder="아직 없어요" align="end" clearable min={getTodayKey()} value={company.nextInterviewOn ?? ""} onChange={schedule} />
      </div>

      <div className="flex items-center justify-between gap-3">
        <h3 className="text-lg font-bold text-text">
          면접 후기 {reviews.length > 0 && <span className="text-primary">{reviews.length}</span>}
        </h3>
        <AppButton onClick={() => setEditing(createInterviewReview(getTodayKey()))}>후기 쓰기</AppButton>
      </div>

      {reviews.length === 0 && (
        <p className="mt-3 text-sm text-textSecondary">받은 질문을 남겨 두면, 대답 못 한 질문을 Daily에서 다시 연습할 수 있어요.</p>
      )}

      <ul className="flex flex-col divide-y divide-border list-none">
        {reviews.map((review) => (
          <li key={review.id} className="py-5 last:pb-0">
            <div className="flex items-center justify-between gap-2">
              <p className="min-w-0 text-base font-semibold text-text">
                {review.round} <span className="ml-1 text-sm font-normal text-textSecondary">{formatDate(review.dateKey)}</span>
              </p>
              <div className="flex shrink-0 -mr-2">
                <AppButton variant="ghost" color="gray" size="sm" onClick={() => setEditing(review)}>
                  수정
                </AppButton>
                <AppButton variant="ghost" color="red" size="sm" onClick={() => setRemoving(review)}>
                  삭제
                </AppButton>
              </div>
            </div>

            <ul className="flex flex-col gap-4 mt-3 list-none">
              {review.questions.map((item) => (
                <li key={item.id}>
                  <p className="text-base font-medium text-text break-words">{item.question}</p>
                  {item.answer && <p className="mt-1 text-sm leading-6 text-textSecondary whitespace-pre-wrap break-words">{item.answer}</p>}
                  <button
                    type="button"
                    aria-pressed={item.isPracticing}
                    disabled={isSaving}
                    onClick={() => togglePractice(review, item.id)}
                    className={cn(
                      "mt-2 min-h-[36px] px-3 text-sm font-semibold rounded-full border",
                      item.isPracticing ? "bg-brand-soft text-brand-ink border-transparent" : "text-textSecondary border-border",
                    )}
                  >
                    {item.isPracticing ? "Daily에서 연습 중" : "다시 연습하기"}
                  </button>
                </li>
              ))}
            </ul>

            {review.regret && (
              <div className="mt-4 p-4 rounded-md bg-gray-50">
                <p className="text-sm font-semibold text-text">아쉬웠던 점</p>
                <p className="mt-1 text-sm leading-6 text-textSecondary whitespace-pre-wrap break-words">{review.regret}</p>
              </div>
            )}
          </li>
        ))}
      </ul>

      {editing && (
        <InterviewFormDialog
          companyName={company.name}
          initial={editing}
          isNew={!reviews.some((review) => review.id === editing.id)}
          isSaving={isSaving}
          onSave={(review) => save(upsertInterview(reviews, review))}
          onClose={() => setEditing(null)}
        />
      )}
      <AppConfirmDialog
        open={removing !== null}
        danger
        title="면접 후기를 삭제할까요?"
        description="적어 둔 질문과 답이 사라지고 되돌릴 수 없어요."
        confirmText="삭제"
        loading={isSaving}
        onConfirm={() => save(reviews.filter((review) => review.id !== removing?.id))}
        onCancel={() => setRemoving(null)}
      />
    </section>
  );
}
