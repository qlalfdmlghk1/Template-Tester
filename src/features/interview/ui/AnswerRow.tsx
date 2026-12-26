import { useState } from "react";
import AppIcon from "@/shared/ui/atoms/AppIcon/AppIcon";
import { cn } from "@/shared/lib/cn";
import type { InterviewAnswer } from "@/entities/interview-answer/model/interview-answer.type";
import { AnswerPanel } from "./AnswerPanel";
import { AnswerTags } from "./AnswerTags";

interface AnswerRowProps {
  item: InterviewAnswer;
  /** 처음부터 펼쳐 둔다 */
  defaultOpen?: boolean;
  onSave: (answer: string) => Promise<void>;
  /** 이번 주에 읽었는지. onReview를 넘기면 "봤어요"가 보인다 */
  isReviewed?: boolean;
  onReview?: () => void;
}

/** 질문 한 줄. 누르면 답변이 펼쳐지고 그 자리에서 고친다 */
export function AnswerRow({ item, defaultOpen = false, onSave, isReviewed = false, onReview }: AnswerRowProps) {
  const [isOpen, setIsOpen] = useState(defaultOpen);
  const [draft, setDraft] = useState<string | null>(null);

  const handleReview = () => {
    setIsOpen(false);
    onReview?.();
  };

  return (
    <li>
      <button type="button" aria-expanded={isOpen} onClick={() => setIsOpen((prev) => !prev)} className="flex items-center w-full min-h-[60px] gap-3 px-4 sm:px-5 py-3.5 text-left transition-colors hover:bg-background">
        <span className="flex-1 min-w-0">
          <span className="block mb-1.5 text-base font-semibold leading-snug text-text">{item.question}</span>
          <AnswerTags item={item}>{onReview && isReviewed ? <span className="font-semibold text-primary">✓ 봤어요</span> : undefined}</AnswerTags>
        </span>
        <AppIcon name="chevron-down" size={18} className={cn("shrink-0 text-textSecondary transition-transform", isOpen && "rotate-180")} />
      </button>
      {isOpen && (
        <div className="px-4 sm:px-5 pt-1 pb-5">
          <AnswerPanel item={item} draft={draft} onDraftChange={setDraft} onSave={onSave} onReview={onReview && !isReviewed ? handleReview : undefined} />
        </div>
      )}
    </li>
  );
}
