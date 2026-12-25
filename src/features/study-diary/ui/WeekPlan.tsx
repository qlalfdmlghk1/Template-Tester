import AppButton from "@/shared/ui/atoms/AppButton/AppButton";
import AppIcon from "@/shared/ui/atoms/AppIcon/AppIcon";
import { cn } from "@/shared/lib/cn";
import { WEEKDAY_LABELS, addDaysToDateKey, getWeek, getWeekday, parseDateKey } from "@/shared/lib/date";
import type { DayPlan } from "../model/routine";
import { SmileStamp } from "./Mascot";

interface WeekPlanProps {
  /** 월요일부터 일요일까지 */
  plans: DayPlan[];
  todayKey: string;
  /** 앞뒤 주로 옮긴다 (-1, 1) */
  onMove: (amount: number) => void;
  /** 지난 주는 바꿀 수 없어 넘기지 않는다 */
  onEdit?: () => void;
}

const formatDay = (dateKey: string) => {
  const { month, day } = parseDateKey(dateKey);
  return `${month}월 ${day}일`;
};

/** 한 주 동안 요일마다 무엇을 할지 */
export function WeekPlan({ plans, todayKey, onMove, onEdit }: WeekPlanProps) {
  const [monday, sunday] = [plans[0].dateKey, plans[6].dateKey];
  const thisMonday = getWeek(todayKey)[0];
  const title = monday === thisMonday ? "이번 주" : monday === addDaysToDateKey(thisMonday, 7) ? "다음 주" : monday === addDaysToDateKey(thisMonday, -7) ? "지난주" : null;
  const range = `${formatDay(monday)} ~ ${formatDay(sunday)}`;
  const arrowClass = "flex items-center justify-center w-11 h-11 rounded-full text-textSecondary hover:bg-gray-100";

  return (
    <section aria-label="주간 계획" className="p-5 bg-surface rounded-lg shadow-card">
      <div className="flex items-center justify-between gap-3">
        <div aria-live="polite">
          <h2 className="text-lg font-bold tracking-tight text-text">{title ?? range}</h2>
          {title && <p className="mt-0.5 text-sm text-textSecondary">{range}</p>}
        </div>
        <div className="flex shrink-0 -mr-2">
          <button type="button" aria-label="이전 주" className={arrowClass} onClick={() => onMove(-1)}>
            <AppIcon name="chevron-left" size={18} />
          </button>
          <button type="button" aria-label="다음 주" className={arrowClass} onClick={() => onMove(1)}>
            <AppIcon name="chevron-right" size={18} />
          </button>
        </div>
      </div>

      <ol className="mt-3 flex flex-col list-none">
        {plans.map(({ dateKey, status, title: task, detail }) => {
          const isToday = dateKey === todayKey;
          const isFilled = status === "done" || status === "madeUp";
          return (
            <li key={dateKey} aria-current={isToday ? "date" : undefined} className={cn("flex items-center gap-4 -mx-2 px-2 py-3 rounded-md", isToday && "bg-brand-soft")}>
              <span className="shrink-0 w-9 text-center">
                <span className={cn("block text-base font-bold", isToday ? "text-brand-ink" : "text-text")}>{WEEKDAY_LABELS[getWeekday(dateKey)]}</span>
                <span className="block text-xs text-textSecondary">{isToday ? "오늘" : parseDateKey(dateKey).day}</span>
              </span>
              <span className="flex-1 min-w-0">
                <span className={cn("block text-base", status === "planned" || isFilled ? "font-semibold text-text" : "text-textSecondary")}>{task}</span>
                {detail && <span className="block mt-0.5 text-sm text-textSecondary">{detail}</span>}
              </span>
              {isFilled && (
                <span className="shrink-0 w-8 h-8 rounded-full bg-hero text-hero-ink">
                  <SmileStamp />
                </span>
              )}
            </li>
          );
        })}
      </ol>

      {onEdit && (
        <AppButton variant="outline" color="gray" className="w-full mt-4" onClick={onEdit}>
          계획 바꾸기
        </AppButton>
      )}
    </section>
  );
}
