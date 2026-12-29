import { cn } from "@/shared/lib/cn";
import { WEEKDAY_LABELS, getWeekday } from "@/shared/lib/date";
import { formatPercent } from "../model/dailyProgress";
import type { DailyProgress } from "../model/dailyProgress";

/** 전체 진도와 이번 주에 날마다 늘어난 만큼. 연한 막대는 계획한 만큼이다 */
export function DailyGains({ progress, todayKey }: { progress: DailyProgress; todayKey: string }) {
  const { percent, week } = progress;
  const today = week.find(({ dateKey }) => dateKey === todayKey);
  const max = Math.max(...week.flatMap(({ gain, target }) => [gain, target]), 0.1);
  const getHeight = (value: number) => `${(value / max) * 100}%`;

  return (
    <div>
      <div className="flex items-end justify-between gap-3">
        <p>
          <span className="block text-sm text-textSecondary">전체 진도</span>
          <span className="text-3xl font-bold leading-tight tracking-tight tabular-nums text-text">{formatPercent(percent)}%</span>
        </p>
        {today && today.gain > 0 && <p className="mb-1 px-3 py-1 text-base font-bold rounded-full bg-hero text-hero-ink tabular-nums">오늘 +{formatPercent(today.gain)}%</p>}
        {today && today.gain === 0 && today.target > 0 && <p className="mb-1 text-sm text-textSecondary tabular-nums">오늘 것을 하면 +{formatPercent(today.target)}%</p>}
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
    </div>
  );
}
