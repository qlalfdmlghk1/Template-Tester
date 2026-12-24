import AppIcon from "@/shared/ui/atoms/AppIcon/AppIcon";
import { AppIconTile } from "@/shared/ui/atoms/AppIconTile";
import { cn } from "@/shared/lib/cn";
import { WEEKDAY_LABELS, getWeek, getWeekday } from "@/shared/lib/date";

interface SolveSummaryProps {
  todayKey: string;
  total: number;
  /** 달력에 보이는 달의 풀이 수 */
  monthCount: number;
  /** 그날 기록이 있는지 */
  hasLog: (dateKey: string) => boolean;
  isLoading?: boolean;
}

/** 코테 달력 위의 요약 — 쉬는 날이 있어도 괜찮도록 연속 기록 대신 이번 주에 푼 날을 앞세운다 */
export function SolveSummary({ todayKey, total, monthCount, hasLog, isLoading = false }: SolveSummaryProps) {
  const week = getWeek(todayKey).map((dateKey) => ({
    dateKey,
    weekday: WEEKDAY_LABELS[getWeekday(dateKey)],
    solved: hasLog(dateKey),
  }));
  const solvedDays = week.filter(({ solved }) => solved).length;

  return (
    <div className="grid grid-cols-2 lg:grid-cols-[2fr_1fr_1fr] gap-3 sm:gap-4 mb-4">
      <section
        aria-label="이번 주 풀이"
        className="col-span-2 lg:col-span-1 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 p-5 rounded-lg shadow-card bg-primary text-white"
      >
        <div>
          <p className="text-sm font-medium">이번 주에 푼 날</p>
          <p className="mt-1 text-4xl leading-none font-bold tracking-tight tabular-nums">
            {isLoading ? "–" : solvedDays}
            <span className="ml-1 text-xl font-semibold">일</span>
          </p>
          <p className="mt-2 text-sm">{isLoading ? "기록을 불러오는 중이에요" : hasLog(todayKey) ? "오늘도 풀었어요" : "한 문제부터 시작해 보세요"}</p>
        </div>

        <ol aria-label="이번 주" className="flex justify-between sm:justify-start sm:gap-2 list-none">
          {week.map(({ dateKey, weekday, solved }) => {
            const isToday = dateKey === todayKey;

            return (
              <li key={dateKey} className="flex flex-col items-center gap-1.5">
                <span
                  className={cn(
                    "flex items-center justify-center w-8 h-8 rounded-full border-2",
                    solved ? "border-white bg-white text-primary" : "border-current",
                    !solved && (isToday ? "border-dashed" : "opacity-40"),
                  )}
                >
                  {solved && <AppIcon name="check" size={16} />}
                </span>
                <span className={cn("text-xs", isToday && "font-bold")}>{isToday ? "오늘" : weekday}</span>
                <span className="sr-only">{solved ? "풀이 있음" : "풀이 없음"}</span>
              </li>
            );
          })}
        </ol>
      </section>

      <SummaryTile icon="calendar-days" label="이번 달" value={isLoading ? "–" : monthCount} />
      <SummaryTile icon="check-circle" label="총 풀이" value={isLoading ? "–" : total} />
    </div>
  );
}

function SummaryTile({ icon, label, value }: { icon: string; label: string; value: number | string }) {
  return (
    <div className="flex flex-col justify-between gap-4 p-4 sm:p-5 bg-surface border border-border rounded-lg shadow-card">
      <div className="flex items-center justify-between gap-2">
        <p className="text-sm font-medium text-textSecondary">{label}</p>
        <AppIconTile name={icon} className="w-9 h-9 rounded-md [&_svg]:w-5 [&_svg]:h-5" />
      </div>
      <p className="text-3xl leading-none font-bold tracking-tight text-text tabular-nums">
        {value}
        <span className="ml-1 text-base font-medium text-textSecondary">문제</span>
      </p>
    </div>
  );
}
