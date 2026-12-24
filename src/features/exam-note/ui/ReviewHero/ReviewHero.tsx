import { cn } from "@/shared/lib/cn";
import type { DayLoad } from "../../model/schedule";

interface ReviewHeroProps {
  dueCount: number;
  /** 오늘부터 7일 동안 풀 문제 수 */
  forecast: DayLoad[];
  onStart: () => void;
}

/** 오늘 할 일과 앞으로 7일의 양 */
export function ReviewHero({ dueCount, forecast, onStart }: ReviewHeroProps) {
  const max = Math.max(1, ...forecast.map((day) => day.count));

  return (
    <section
      aria-label="오늘 다시 풀 문제"
      className="flex flex-col sm:flex-row sm:items-stretch sm:justify-between gap-6 p-6 rounded-lg shadow-card bg-primary text-white"
    >
      <div className="flex flex-col justify-between gap-5">
        <h3 className="text-[26px] leading-snug font-bold tracking-tight">
          {dueCount > 0 ? (
            <>
              오늘은 {dueCount}문제만
              <br />
              다시 풀면 돼요
            </>
          ) : (
            <>
              오늘 복습은
              <br />
              모두 끝났어요
            </>
          )}
        </h3>
        {dueCount > 0 && (
          <button
            type="button"
            onClick={onStart}
            className="w-full sm:w-44 min-h-[52px] px-6 text-base font-bold rounded-full bg-white text-primary active:scale-[0.98] transition-transform"
          >
            지금 풀기
          </button>
        )}
      </div>

      <ol aria-label="앞으로 7일" className="grid grid-cols-7 items-end gap-2 sm:w-72 list-none">
        {forecast.map((day, index) => (
          <li key={day.dateKey} className="flex flex-col items-center gap-1.5">
            <span className={cn("text-xs font-semibold tabular-nums", day.count === 0 && "invisible")}>{day.count}</span>
            <span className="flex items-end w-full h-16">
              <span
                className={cn("w-full rounded-sm bg-white", index > 0 && "opacity-40", day.count === 0 && "opacity-20")}
                style={{ height: `${Math.max(8, (day.count / max) * 100)}%` }}
              />
            </span>
            <span className={cn("text-xs", index === 0 && "font-bold")}>{index === 0 ? "오늘" : day.weekday}</span>
          </li>
        ))}
      </ol>
    </section>
  );
}
