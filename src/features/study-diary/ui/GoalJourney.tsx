import AppIcon from "@/shared/ui/atoms/AppIcon/AppIcon";
import { cn } from "@/shared/lib/cn";
import { CODING_END } from "../model/codingPlan";
import { formatPercent } from "../model/dailyProgress";
import type { DailyProgress } from "../model/dailyProgress";
import { MILESTONES } from "../model/horizon";
import { formatDay, getDaysBetween } from "../model/pace";

interface Station {
  label: string;
  done: number;
  total: number;
  unit: string;
  color: string;
  /** 넘기면 이름을 눌러 자세히 볼 수 있다 */
  onDetail?: () => void;
}

/** 할 것 하나가 블록 하나. 한 만큼 채워지고, 지금 할 블록에는 테두리를 두른다 */
function StationBlocks({ station: { label, done, total, unit, color, onDetail }, order, isCurrent }: { station: Station; order: number; isCurrent: boolean }) {
  const current = Math.floor(done + 1e-6);
  const isDone = current >= total;
  return (
    <li className="mt-4">
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-base whitespace-nowrap">
        <span aria-hidden="true" className={cn("flex items-center justify-center shrink-0 w-6 h-6 rounded-full text-sm font-bold", isCurrent || isDone ? "bg-hero text-hero-ink" : "bg-gray-100 text-textSecondary")}>
          {isDone ? "✓" : order}
        </span>
        {onDetail ? (
          <button type="button" aria-haspopup="dialog" onClick={onDetail} className="group flex items-center gap-2 min-h-[32px]">
            <span className="font-semibold text-text">{label}</span>
            <span className="flex items-center gap-0.5 text-sm font-semibold text-primary group-hover:underline underline-offset-4">
              진도 보기
              <AppIcon name="chevron-right" size={14} />
            </span>
          </button>
        ) : (
          <span className="font-semibold text-text">{label}</span>
        )}
        {isCurrent && <span className="px-2 py-0.5 text-sm font-semibold rounded-sm bg-brand-soft text-brand-ink">지금 여기</span>}
        <span className="ml-auto text-textSecondary tabular-nums">
          <span className="font-bold text-text">{current}</span> / {total}
          {unit}
        </span>
      </div>
      <div aria-hidden="true" className="grid grid-cols-10 gap-1 mt-2">
        {Array.from({ length: total }, (_, index) => (
          <span key={index} className={cn("h-4 rounded-sm overflow-hidden bg-gray-100", isCurrent && index === current && "ring-2 ring-primary")}>
            <span className={cn("block h-full", color)} style={{ width: `${Math.min(1, Math.max(0, done - index)) * 100}%` }} />
          </span>
        ))}
      </div>
    </li>
  );
}

/** 1차 목표까지 무엇이 얼마나 있고, 지금 어디쯤인지 */
export function GoalJourney({ progress, todayKey, onCodingDetail }: { progress: DailyProgress; todayKey: string; onCodingDetail?: () => void }) {
  const { percent, js, coding } = progress;
  const daysLeft = getDaysBetween(todayKey, CODING_END);
  const stations: Station[] = [
    { label: "JS 문법", ...js, unit: "일치", color: "bg-yellow-400" },
    { label: "코드트리", ...coding, unit: "문제", color: "bg-hero", onDetail: onCodingDetail },
  ];
  const currentIndex = stations.findIndex(({ done, total }) => done + 1e-6 < total);

  return (
    <section aria-label="1차 목표">
      <ol aria-label="전체 목표" className="grid grid-cols-3 list-none text-center">
        {MILESTONES.map(({ id, label, dateKey }, index) => (
          <li key={id} className="relative flex flex-col items-center min-w-0">
            {index > 0 && <span aria-hidden="true" className="absolute top-3 right-1/2 w-full border-t-2 border-dashed border-gray-300" />}
            <span aria-hidden="true" className={cn("relative z-10 flex items-center justify-center w-6 h-6 rounded-full text-sm font-bold", index === 0 ? "bg-primary text-white" : "bg-gray-200 text-textSecondary")}>
              {index + 1}
            </span>
            <span className={cn("mt-1 text-sm", index === 0 ? "font-bold text-primary" : "text-textSecondary")}>{label}</span>
            <span className="text-xs text-textSecondary tabular-nums">{formatDay(dateKey)}</span>
          </li>
        ))}
      </ol>

      <div className="mt-5 p-4 rounded-md bg-gray-50">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h3 className="text-base font-bold text-text">1차 목표: 지원 준비</h3>
            <p className="text-sm text-textSecondary tabular-nums">{formatDay(CODING_END)}까지</p>
          </div>
          {daysLeft >= 0 && <span className="shrink-0 text-xl font-bold text-primary tabular-nums">{daysLeft === 0 ? "오늘" : `D-${daysLeft}`}</span>}
        </div>
        <ol className="list-none">
          {stations.map((station, index) => (
            <StationBlocks key={station.label} station={station} order={index + 1} isCurrent={index === currentIndex} />
          ))}
        </ol>
        <p className="mt-4 text-base text-center text-text">
          {currentIndex < 0 ? (
            "1차 목표를 다 이뤘어요!"
          ) : (
            <>
              1차 목표까지 <strong className="text-xl text-primary tabular-nums">{formatPercent(percent)}%</strong> 왔어요
            </>
          )}
        </p>
      </div>
    </section>
  );
}
