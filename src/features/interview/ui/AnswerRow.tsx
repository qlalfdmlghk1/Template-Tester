import { useState } from "react";
import AppButton from "@/shared/ui/atoms/AppButton/AppButton";
import AppIcon from "@/shared/ui/atoms/AppIcon/AppIcon";
import { AppTextarea } from "@/shared/ui/atoms/AppTextarea";
import { cn } from "@/shared/lib/cn";
import { parseDateKey } from "@/shared/lib/date";
import type { InterviewAnswer } from "@/entities/interview-answer/model/interview-answer.type";

interface AnswerRowProps {
  item: InterviewAnswer;
  /** 처음부터 펼쳐 둔다 */
  defaultOpen?: boolean;
  onSave: (answer: string) => Promise<void>;
  /** 이번 주에 읽었는지. 넘기면 "봤어요"가 보인다 */
  isReviewed?: boolean;
  onReview?: () => void;
}

function getStatus({ answer, practicedOn, result }: InterviewAnswer): string {
  if (!answer) return "답변 없음";
  if (!practicedOn) return "연습 전";
  const { month, day } = parseDateKey(practicedOn);
  return `${month}월 ${day}일 ${result === "fix" ? "고침" : "연습함"}`;
}

/** 질문 한 줄. 누르면 답변이 펼쳐지고 그 자리에서 고친다 */
export function AnswerRow({ item, defaultOpen = false, onSave, isReviewed = false, onReview }: AnswerRowProps) {
  const [isOpen, setIsOpen] = useState(defaultOpen);
  const [draft, setDraft] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [showsPrevious, setShowsPrevious] = useState(false);

  const save = async () => {
    if (draft === null) return;
    setIsSaving(true);
    try {
      await onSave(draft);
      setDraft(null);
    } catch {
      // 실패 안내는 화면이 띄운다. 적던 글은 그대로 둔다
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <li>
      <button type="button" aria-expanded={isOpen} onClick={() => setIsOpen((prev) => !prev)} className="flex items-center w-full min-h-[60px] gap-3 px-4 sm:px-5 py-3.5 text-left transition-colors hover:bg-background">
        <span className="flex-1 min-w-0">
          <span className="block text-base font-semibold leading-snug text-text">{item.question}</span>
          <span className="flex flex-wrap items-center gap-x-2 gap-y-1 mt-1.5 text-sm text-textSecondary">
            <span className="px-2 py-0.5 font-semibold rounded-sm bg-purple-100 text-purple-700">{item.category}</span>
            {item.isCore && <span className="px-2 py-0.5 font-semibold rounded-sm bg-yellow-100 text-yellow-800">핵심</span>}
            {item.isMissed && <span className="px-2 py-0.5 font-semibold rounded-sm bg-brand-soft text-brand-ink">막힌 질문</span>}
            {onReview && isReviewed ? <span className="font-semibold text-primary">✓ 봤어요</span> : getStatus(item)}
          </span>
        </span>
        <AppIcon name="chevron-down" size={18} className={cn("shrink-0 text-textSecondary transition-transform", isOpen && "rotate-180")} />
      </button>
      {isOpen && (
        <div className="px-4 sm:px-5 pb-5">
          {item.note && <p className="p-3 text-sm leading-relaxed whitespace-pre-line rounded-md bg-brand-soft text-text">{item.note}</p>}
          {draft === null ? (
            <>
              {item.answer && <p className="mt-3 p-4 text-base leading-relaxed whitespace-pre-line rounded-md bg-background text-text">{item.answer}</p>}
              <div className="flex flex-wrap gap-2 mt-4">
                {onReview && !isReviewed && (
                  <AppButton
                    size="sm"
                    onClick={() => {
                      setIsOpen(false);
                      onReview();
                    }}
                  >
                    봤어요
                  </AppButton>
                )}
                <AppButton size="sm" variant="outline" onClick={() => setDraft(item.answer)}>
                  {item.answer ? "고치기" : "답변 적기"}
                </AppButton>
                {item.previousAnswer && (
                  <AppButton size="sm" variant="ghost" color="gray" onClick={() => setShowsPrevious((prev) => !prev)}>
                    {showsPrevious ? "예전 답변 접기" : "예전 답변 보기"}
                  </AppButton>
                )}
              </div>
              {showsPrevious && item.previousAnswer && <p className="mt-3 p-3 text-sm leading-relaxed whitespace-pre-line rounded-md bg-gray-100 text-textSecondary">{item.previousAnswer}</p>}
            </>
          ) : (
            <>
              <AppTextarea aria-label="내 답변" className="mt-3" value={draft} rows={8} autoResize maxRows={20} onChange={(event) => setDraft(event.target.value)} />
              <div className="flex gap-2 mt-3">
                <AppButton size="sm" loading={isSaving} disabled={!draft.trim()} onClick={save}>
                  저장
                </AppButton>
                <AppButton size="sm" variant="ghost" color="gray" disabled={isSaving} onClick={() => setDraft(null)}>
                  취소
                </AppButton>
              </div>
            </>
          )}
        </div>
      )}
    </li>
  );
}
