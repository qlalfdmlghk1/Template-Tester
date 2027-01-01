import { useState } from "react";
import AppIcon from "@/shared/ui/atoms/AppIcon/AppIcon";
import { cn } from "@/shared/lib/cn";
import type { AnswerView } from "@/entities/interview-answer/model/answerVersion";
import { AnswerPanel } from "./AnswerPanel";
import { AnswerTags } from "./AnswerTags";
import type { VersionActions } from "./versionActions";

interface AnswerRowProps {
  item: AnswerView;
  versionActions: VersionActions;
  /** 처음부터 펼쳐 둔다 */
  defaultOpen?: boolean;
  onSave: (answer: string) => Promise<void>;
  /** 이번 주에 읽었는지. onReview를 넘기면 "확인 완료"가 보인다 */
  isReviewed?: boolean;
  onReview?: (isRead: boolean) => void;
}

/** 질문 한 줄. 누르면 답변이 펼쳐지고 그 자리에서 고친다 */
export function AnswerRow({ item, versionActions, defaultOpen = false, onSave, isReviewed = false, onReview }: AnswerRowProps) {
  const [isOpen, setIsOpen] = useState(defaultOpen);
  const [draft, setDraft] = useState<string | null>(null);

  const handleReview = (isRead: boolean) => {
    if (isRead) setIsOpen(false);
    onReview?.(isRead);
  };

  return (
    <li>
      <button type="button" aria-expanded={isOpen} onClick={() => setIsOpen((prev) => !prev)} className="flex items-center w-full min-h-[60px] gap-3 px-4 sm:px-5 py-3.5 text-left transition-colors hover:bg-background">
        <span className="flex-1 min-w-0">
          <span className="block mb-1.5 text-base font-semibold leading-snug text-text">{item.question}</span>
          <AnswerTags item={item}>{onReview && isReviewed ? <span className="font-semibold text-primary">✓ 확인 완료</span> : undefined}</AnswerTags>
        </span>
        <AppIcon name="chevron-down" size={18} className={cn("shrink-0 text-textSecondary transition-transform", isOpen && "rotate-180")} />
      </button>
      {isOpen && (
        <div className="px-4 sm:px-5 pt-1 pb-5">
          <AnswerPanel item={item} versionActions={versionActions} draft={draft} onDraftChange={setDraft} onSave={onSave} isReviewed={isReviewed} onReview={onReview && handleReview} />
        </div>
      )}
    </li>
  );
}
