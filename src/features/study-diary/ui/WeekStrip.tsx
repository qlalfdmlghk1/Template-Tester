import AppIcon from "@/shared/ui/atoms/AppIcon/AppIcon";
import { cn } from "@/shared/lib/cn";
import { addDaysToDateKey, parseDateKey } from "@/shared/lib/date";
import { getWeek } from "../model/diary";

const WEEKDAYS = ["월", "화", "수", "목", "금", "토", "일"];

interface WeekStripProps {
  selected: string;
  todayKey: string;
  studied: Set<string>;
  onSelect: (dateKey: string) => void;
}

/** 한 주를 가로로 늘어놓고 공부한 날을 채워 보여준다. 누르면 그날 다이어리로 간다 */
export function WeekStrip({ selected, todayKey, studied, onSelect }: WeekStripProps) {
  const week = getWeek(selected);
  const count = week.filter((dateKey) => studied.has(dateKey)).length;
  const arrowClass = "flex items-center justify-center w-10 h-10 rounded-full text-textSecondary hover:bg-gray-100";

  return (
    <section aria-label="이번 주 공부 기록" className="p-5 bg-surface rounded-lg shadow-card">
      <div className="flex items-center justify-between -mt-1 mb-2">
        <p className="text-sm text-textSecondary">
          이 주에 <span className="font-bold text-primary">{count}일</span> 공부했어요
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
              aria-label={`${month}월 ${day}일${isStudied ? ", 공부함" : ""}`}
              onClick={() => onSelect(dateKey)}
              className="flex flex-col items-center gap-1.5 py-1"
            >
              <span className={cn("text-xs", dateKey === todayKey ? "font-bold text-primary" : "text-textSecondary")}>
                {dateKey === todayKey ? "오늘" : WEEKDAYS[index]}
              </span>
              <span
                className={cn(
                  "flex items-center justify-center w-10 h-10 rounded-full text-sm font-semibold tabular-nums",
                  isStudied ? "bg-primary text-white" : "bg-gray-100 text-textSecondary",
                  isSelected && "ring-2 ring-primary ring-offset-2 ring-offset-surface",
                )}
              >
                {day}
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
