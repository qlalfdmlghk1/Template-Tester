import { useState } from "react";
import AppIcon from "@/shared/ui/atoms/AppIcon/AppIcon";
import { AppSwitch } from "@/shared/ui/atoms/AppSwitch";
import { AppTextInput } from "@/shared/ui/atoms/AppTextInput";
import { cn } from "@/shared/lib/cn";
import { useDebounce } from "@/shared/lib/useDebounce";
import { useMediaQuery } from "@/shared/lib/useMediaQuery";
import type { AnswerView } from "@/entities/interview-answer/model/answerVersion";
import { ANSWER_CATEGORIES } from "@/entities/interview-answer/model/interview-answer.type";
import type { AnswerCategory, InterviewAnswer } from "@/entities/interview-answer/model/interview-answer.type";
import { filterAnswers } from "../model/practice";
import { AnswerBrowser } from "./AnswerBrowser";
import { AnswerRow } from "./AnswerRow";
import type { VersionActions } from "./versionActions";

interface AnswerListProps {
  answers: InterviewAnswer[];
  /** 볼 버전을 고른 모양으로 바꾼다. 검색은 모든 버전에서 한다 */
  toView: (item: InterviewAnswer) => AnswerView;
  versionActions: VersionActions;
  onSave: (item: AnswerView, answer: string) => Promise<void>;
}

const CATEGORIES: (AnswerCategory | null)[] = [null, ...ANSWER_CATEGORIES];

/** 모아 둔 답변을 검색하고 분야로 골라 본다 */
export function AnswerList({ answers, toView, versionActions, onSave }: AnswerListProps) {
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState<AnswerCategory | null>(null);
  const [isEmptyOnly, setIsEmptyOnly] = useState(false);
  const [isAskedOnly, setIsAskedOnly] = useState(false);
  const isWide = useMediaQuery("(min-width: 1024px)");
  const keyword = useDebounce(search, 300);
  const visible = filterAnswers(answers, { keyword, category, isEmptyOnly, isAskedOnly }).map(toView);

  return (
    <>
      <AppTextInput type="search" size="lg" aria-label="질문 검색" placeholder="질문이나 답변을 검색해 보세요" iconLeft={<AppIcon name="magnifying-glass" size={18} />} className="mt-4" value={search} onChange={(event) => setSearch(event.target.value)} />
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3 mt-3">
        <div role="group" aria-label="분야 고르기" className="flex flex-wrap gap-1.5">
          {CATEGORIES.map((option) => (
            <button
              key={option ?? "전체"}
              type="button"
              aria-pressed={category === option}
              onClick={() => setCategory(option)}
              className={cn(
                "relative h-9 px-3 sm:px-3.5 text-sm font-medium rounded-full border transition-colors before:absolute before:-inset-y-1.5 before:inset-x-0",
                category === option ? "border-transparent bg-brand-soft text-brand-ink font-semibold" : "border-border bg-surface text-textSecondary hover:text-text",
              )}
            >
              {option ?? "전체"}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap gap-x-5 gap-y-2">
          <AppSwitch size="sm" label="기출만 보기" checked={isAskedOnly} onChange={setIsAskedOnly} />
          <AppSwitch size="sm" label="답변 없는 것만 보기" checked={isEmptyOnly} onChange={setIsEmptyOnly} />
        </div>
      </div>
      <p role="status" className="mt-4 px-1 text-sm text-textSecondary">
        질문 <span className="font-semibold tabular-nums text-text">{visible.length}개</span>
      </p>
      {visible.length === 0 ? (
        <p className="py-12 text-center text-sm text-textSecondary">조건에 맞는 질문이 없어요.</p>
      ) : isWide ? (
        <AnswerBrowser items={visible} versionActions={versionActions} onSave={onSave} />
      ) : (
        <ul className="mt-2 overflow-hidden bg-surface rounded-lg shadow-card divide-y divide-border list-none">
          {visible.map((item) => (
            <AnswerRow key={item.id} item={item} versionActions={versionActions} onSave={(answer) => onSave(item, answer)} />
          ))}
        </ul>
      )}
    </>
  );
}
