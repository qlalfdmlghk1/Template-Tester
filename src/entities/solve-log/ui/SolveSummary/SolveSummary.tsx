import AppIcon from "@/shared/ui/atoms/AppIcon/AppIcon";
import { AppIconTile } from "@/shared/ui/atoms/AppIconTile";
import { cn } from "@/shared/lib/cn";
import { WEEKDAY_LABELS, addDaysToDateKey } from "@/shared/lib/date";

interface SolveSummaryProps {
  todayKey: string;
  /** 연속 학습일 (오늘 아직 안 풀었어도 어제까지 이어졌으면 살아 있다) */
  streak: number;
  total: number;
  /** 달력에 보이는 달의 풀이 수 */
  monthCount: number;
  /** 그날 기록이 있는지 */
  hasLog: (dateKey: string) => boolean;
  isLoading?: boolean;
}

function getStreakMessage(streak: number, solvedToday: boolean): string {
  if (streak === 0) return "오늘 한 문제로 시작해 보세요";
  return solvedToday ? "오늘도 풀었어요" : `오늘 풀면 ${streak + 1}일째예요`;
}

/** 코테 달력 위의 요약 — 연속 학습을 메인 색으로 앞세우고 최근 7일을 함께 보여준다 */
export function SolveSummary({ todayKey, streak, total, monthCount, hasLog, isLoading = false }: SolveSummaryProps) {
  const recentDays = Array.from({ length: 7 }, (_, index) => {
    const dateKey = addDaysToDateKey(todayKey, index - 6);
    return {
      dateKey,
      weekday: WEEKDAY_LABELS[new Date(`${dateKey}T00:00:00Z`).getUTCDay()],
      solved: hasLog(dateKey),
    };
  });

  return (
    <div className="grid grid-cols-2 lg:grid-cols-[2fr_1fr_1fr] gap-3 sm:gap-4 mb-4">
      <section
        aria-label="연속 학습"
        className="col-span-2 lg:col-span-1 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 p-5 rounded-lg shadow-card bg-primary text-white"
      >
        <div>
          <p className="text-sm font-medium">연속 학습</p>
          <p className="mt-1 text-4xl leading-none font-bold tracking-tight tabular-nums">
            {isLoading ? "–" : streak}
            <span className="ml-1 text-xl font-semibold">일</span>
          </p>
          <p className="mt-2 text-sm">{isLoading ? "기록을 불러오는 중이에요" : getStreakMessage(streak, hasLog(todayKey))}</p>
        </div>

        <ol aria-label="최근 7일" className="flex justify-between sm:justify-start sm:gap-2 list-none">
          {recentDays.map(({ dateKey, weekday, solved }) => {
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
