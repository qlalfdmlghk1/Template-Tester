import AppIcon from "@/shared/ui/atoms/AppIcon/AppIcon";
import { cn } from "@/shared/lib/cn";
import { addDaysToDateKey, getWeek, parseDateKey } from "@/shared/lib/date";
import { WEEKEND_GOAL } from "../model/routine";
import type { WeekStatus } from "../model/routine";
import { SmileStamp } from "./Mascot";

const WEEKDAYS = ["월", "화", "수", "목", "금", "토", "일"];

interface WeekStripProps {
  selected: string;
  todayKey: string;
  studied: ReadonlySet<string>;
  /** 보고 있는 주의 상태 */
  status: WeekStatus;
  /** 이번 주에만 넘긴다 */
  message?: string;
  /** 쉬거나 약속이 있는 날 */
  isOff: (dateKey: string) => boolean;
  onEditWeek?: () => void;
  onSelect: (dateKey: string) => void;
}

/** 한 주를 가로로 늘어놓고 공부한 날을 채워 보여준다. 누르면 그날 다이어리로 간다 */
export function WeekStrip({ selected, todayKey, studied, status, message, isOff, onEditWeek, onSelect }: WeekStripProps) {
  const week = getWeek(selected);
  const arrowClass = "flex items-center justify-center w-10 h-10 rounded-full text-textSecondary hover:bg-gray-100";

  return (
    <section aria-label="이번 주 공부 기록" className="p-5 bg-surface rounded-lg shadow-card">
      <div className="flex items-center justify-between -mt-1 mb-2">
        <p className="flex items-baseline gap-4 text-sm text-textSecondary">
          <span>
            평일 <span className="text-xl font-bold text-primary tabular-nums">{status.filled}</span> / {status.goal}일
          </span>
          <span>
            주말 <span className="text-xl font-bold text-primary tabular-nums">{status.weekendFilled}</span> / {WEEKEND_GOAL}일
          </span>
        </p>
        <div className="flex -mr-2">
          <button type="button" aria-label="지난주" className={arrowClass} onClick={() => onSelect(addDaysToDateKey(selected, -7))}>
            <AppIcon name="chevron-left" size={18} />
          </button>
          <button type="button" aria-label="다음 주" className={arrowClass} onClick={() => onSelect(addDaysToDateKey(selected, 7))}>
            <AppIcon name="chevron-right" size={18} />
          </button>
        </div>
      </div>
      <div className="grid grid-cols-7">
        {week.map((dateKey, index) => {
          const isStudied = studied.has(dateKey);
          const isSelected = dateKey === selected;
          const { month, day } = parseDateKey(dateKey);

          return (
            <button
              key={dateKey}
              type="button"
              aria-pressed={isSelected}
              aria-label={`${month}월 ${day}일${isStudied ? ", 공부함" : isOff(dateKey) ? ", 쉬는 날" : ""}`}
              onClick={() => onSelect(dateKey)}
              className="flex flex-col items-center gap-1.5 py-1"
            >
              <span className={cn("text-xs", dateKey === todayKey ? "font-bold text-primary" : "text-textSecondary")}>
                {dateKey === todayKey ? "오늘" : WEEKDAYS[index]}
              </span>
              <span
                className={cn(
                  "flex items-center justify-center w-8 h-8 min-[360px]:w-10 min-[360px]:h-10 rounded-full text-sm font-semibold tabular-nums",
                  isStudied ? "bg-primary text-white" : "bg-gray-100 text-textSecondary",
                  isSelected && "ring-2 ring-primary ring-offset-2 ring-offset-surface",
                )}
              >
                {isStudied ? <SmileStamp /> : isOff(dateKey) ? "쉼" : day}
              </span>
            </button>
          );
        })}
      </div>
      {(message || onEditWeek) && (
        <div className="flex items-center justify-between gap-3 mt-4">
          <p className="text-sm font-semibold text-text">{message}</p>
          {onEditWeek && (
            <button type="button" onClick={onEditWeek} className="shrink-0 min-h-[40px] text-sm font-semibold text-primary">
              이번 주 바꾸기
            </button>
          )}
        </div>
      )}
    </section>
  );
}
