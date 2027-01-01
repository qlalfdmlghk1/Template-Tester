import { cn } from "@/shared/lib/cn";
import { WEEKDAY_LABELS, getWeekday } from "@/shared/lib/date";
import { formatPercent } from "../model/dailyProgress";
import type { DailyProgress } from "../model/dailyProgress";

/** 이번 주에 날마다 늘어난 만큼. 연한 막대는 계획한 만큼이다 */
export function DailyGains({ progress, todayKey }: { progress: DailyProgress; todayKey: string }) {
  const { week } = progress;
  const today = week.find(({ dateKey }) => dateKey === todayKey);
  const max = Math.max(...week.flatMap(({ gain, target }) => [gain, target]), 0.1);
  const getHeight = (value: number) => `${(value / max) * 100}%`;

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
        <h3 className="text-base font-bold text-text">이번 주에 한 만큼</h3>
        {today && today.gain > 0 && <p className="px-3 py-1 text-base font-bold rounded-full bg-hero text-hero-ink tabular-nums">오늘 +{formatPercent(today.gain)}%</p>}
        {today && today.gain === 0 && today.target > 0 && <p className="text-sm text-textSecondary tabular-nums">오늘 것을 하면 +{formatPercent(today.target)}%</p>}
      </div>

      <ol aria-label="이번 주에 날마다 늘어난 진도" className="grid grid-cols-7 gap-1.5 mt-4 list-none">
        {week.map(({ dateKey, gain, target }) => {
          const isToday = dateKey === todayKey;
          const weekday = WEEKDAY_LABELS[getWeekday(dateKey)];
          return (
            <li key={dateKey} className="flex flex-col items-center min-w-0">
              <span className="sr-only">
                {weekday}요일, {gain > 0 ? `${formatPercent(gain)}% 늘었어요` : dateKey > todayKey ? `계획 ${formatPercent(target)}%` : "늘지 않았어요"}
              </span>
              <span aria-hidden="true" className={cn("h-5 text-xs whitespace-nowrap tabular-nums", isToday ? "font-bold text-primary" : "text-textSecondary")}>
                {gain > 0 && `+${formatPercent(gain)}`}
              </span>
              <span aria-hidden="true" className="relative flex items-end w-full max-w-[32px] h-16">
                <span className="absolute inset-x-0 bottom-0 rounded-sm bg-gray-200" style={{ height: getHeight(target) }} />
                <span className={cn("relative w-full rounded-sm", isToday ? "bg-hero" : "bg-hero opacity-70")} style={{ height: getHeight(gain) }} />
              </span>
              <span aria-hidden="true" className={cn("mt-1.5 text-sm", isToday ? "font-bold text-primary" : "text-textSecondary")}>
                {isToday ? "오늘" : weekday}
              </span>
            </li>
          );
        })}
      </ol>
      <ul className="flex justify-center gap-4 mt-3 list-none text-sm text-textSecondary">
        <li className="flex items-center gap-1.5">
          <span aria-hidden="true" className="w-2.5 h-2.5 rounded-sm bg-hero" />한 만큼
        </li>
        <li className="flex items-center gap-1.5">
          <span aria-hidden="true" className="w-2.5 h-2.5 rounded-sm bg-gray-200" />
          계획
        </li>
      </ul>
    </div>
  );
}
