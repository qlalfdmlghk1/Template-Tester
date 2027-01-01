import AppIcon from "@/shared/ui/atoms/AppIcon/AppIcon";
import { cn } from "@/shared/lib/cn";
import type { InterviewAnswer } from "@/entities/interview-answer/model/interview-answer.type";

interface WeekPanelProps {
  items: InterviewAnswer[];
  /** "연습했어요"처럼 끝난 것을 부르는 말 */
  doneLabel: string;
  isDone: (item: InterviewAnswer) => boolean;
  currentId?: string;
  guide: string;
  /** 넘기면 아직 안 한 질문을 눌러 고를 수 있다 */
  onSelect?: (item: InterviewAnswer) => void;
}

/** 이번 주 질문이 몇 개 남았는지 보여준다 */
export function WeekPanel({ items, doneLabel, isDone, currentId, guide, onSelect }: WeekPanelProps) {
  const doneCount = items.filter(isDone).length;
  return (
    <aside aria-label="이번 주 학습 현황" className={cn("p-5 bg-surface rounded-lg shadow-card", !onSelect && "order-first lg:order-none")}>
      <p className="flex items-baseline justify-between gap-3 text-base font-bold text-text">
        이번 주 질문
        <span className="text-sm font-semibold tabular-nums text-textSecondary">
          <span className="text-primary">{doneCount}</span> / {items.length} {doneLabel}
        </span>
      </p>
      <div aria-hidden="true" className="flex gap-1.5 mt-3">
        {items.map((item, index) => (
          <span key={item.id} className={cn("flex-1 h-2 rounded-full", index < doneCount ? "bg-hero" : "bg-gray-100")} />
        ))}
      </div>
      {onSelect && (
        <ol className="-mx-2 mt-3 list-none">
          {items.map((item, index) => {
            const done = isDone(item);
            const isCurrent = item.id === currentId;
            return (
              <li key={item.id}>
                <button
                  type="button"
                  disabled={done}
                  aria-current={isCurrent ? "true" : undefined}
                  onClick={() => onSelect(item)}
                  className={cn("flex items-center w-full min-h-[48px] gap-3 px-2 py-2 text-left text-sm leading-snug rounded-md transition-colors", isCurrent ? "bg-brand-soft font-semibold text-text" : "text-textSecondary enabled:hover:bg-gray-100")}
                >
                  <span aria-hidden="true" className={cn("flex items-center justify-center shrink-0 w-6 h-6 rounded-full font-bold", done || isCurrent ? "bg-hero text-hero-ink" : "bg-gray-100")}>
                    {done ? <AppIcon name="check" size={14} /> : index + 1}
                  </span>
                  <span className="min-w-0">
                    {item.question}
                    {done && <span className="sr-only"> 완료</span>}
                  </span>
                </button>
              </li>
            );
          })}
        </ol>
      )}
      <p className="mt-3 text-sm leading-relaxed text-textSecondary">{guide}</p>
    </aside>
  );
}
