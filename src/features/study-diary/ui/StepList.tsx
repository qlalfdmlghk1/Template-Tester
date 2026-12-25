import { Link } from "react-router-dom";
import { cn } from "@/shared/lib/cn";
import type { StudyStep } from "@/entities/study-day/model/study-day.type";

interface StepListProps {
  steps: StudyStep[];
  /** 지금 할 차례. 시작하기 전이면 넘기지 않는다 */
  current?: number;
  /** 이 공부를 마치고 이어서 할 것 */
  next?: Pick<StudyStep, "label" | "minutes">;
}

const rowClass = "flex items-center gap-3 min-h-[44px] px-3 rounded-sm text-base";
const minuteClass = "shrink-0 w-11 text-sm font-semibold tabular-nums";

/** 공부 한 번의 순서와 시간. 오늘 할 일 카드 안에서만 쓴다 */
export function StepList({ steps, current, next }: StepListProps) {
  return (
    <div className="mt-4 p-1.5 rounded-md bg-hero-soft">
      <ol className="list-none">
        {steps.map((step, index) => {
          const isCurrent = index === current;
          return (
            <li key={step.label} aria-current={isCurrent ? "step" : undefined} className={cn(rowClass, isCurrent && "bg-white text-text")}>
              <span className={minuteClass}>{step.minutes}분</span>
              <span className={cn("flex-1 min-w-0 py-2", isCurrent ? "font-bold" : "font-semibold")}>{step.label}</span>
              {current !== undefined && step.path && (
                <Link to={step.path} className="shrink-0 py-2 text-sm font-bold underline underline-offset-4">
                  열기
                </Link>
              )}
            </li>
          );
        })}
      </ol>
      {next && (
        <p className={cn(rowClass, "mt-1.5 rounded-none border-t border-hero")}>
          <span className={minuteClass}>{next.minutes}분</span>
          <span className="flex-1 min-w-0 py-2">이어서 {next.label}</span>
        </p>
      )}
    </div>
  );
}
