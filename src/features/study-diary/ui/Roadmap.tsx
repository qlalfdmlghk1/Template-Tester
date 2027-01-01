import type { ReactNode } from "react";
import AppIcon from "@/shared/ui/atoms/AppIcon/AppIcon";
import { cn } from "@/shared/lib/cn";
import { parseDateKey } from "@/shared/lib/date";
import type { RoadmapStatus, RoadmapWeek } from "../model/roadmap";
import { Mascot } from "./Mascot";

const toShort = (dateKey: string) => {
  const { month, day } = parseDateKey(dateKey);
  return `${month}/${day}`;
};

const BADGES: Record<RoadmapStatus, { label: string; className: string } | null> = {
  done: { label: "완료", className: "bg-green-100 text-green-800" },
  left: { label: "남음", className: "bg-yellow-100 text-yellow-800" },
  current: { label: "이번 주", className: "bg-primary text-white" },
  ahead: { label: "미리 하는 중", className: "bg-green-100 text-green-800" },
  planned: null,
};

/** 길 위의 점과 다음 점까지의 선 */
function Rail({ status, order, isLast }: { status: RoadmapStatus; order: number; isLast: boolean }) {
  const isPassed = status === "done" || status === "left";
  return (
    <span aria-hidden="true" className="relative flex justify-center self-stretch">
      {!isLast && <span className={cn("absolute top-4 -bottom-4 w-0.5", isPassed ? "bg-hero" : "bg-gray-200")} />}
      <span
        className={cn(
          "relative z-10 flex items-center justify-center w-8 h-8 rounded-full text-sm font-bold tabular-nums",
          status === "done" ? "bg-hero text-hero-ink" : status === "current" ? "bg-surface text-primary ring-2 ring-primary" : status === "left" ? "bg-yellow-100 text-yellow-800" : "bg-gray-100 text-textSecondary",
        )}
      >
        {status === "done" ? <AppIcon name="check" size={16} /> : order}
      </span>
    </span>
  );
}

function WeekRow({ week, isLast }: { week: RoadmapWeek; isLast: boolean }) {
  const { order, range, topics, unit, done, total, status, isOver } = week;
  const badge = BADGES[status];
  const isCurrent = status === "current";
  return (
    <li aria-current={isCurrent ? "step" : undefined} className="grid grid-cols-[32px_minmax(0,1fr)] gap-x-3">
      <Rail status={status} order={order} isLast={isLast} />
      <div className={cn("relative grid sm:grid-cols-[minmax(0,1fr)_200px] items-center gap-x-6 gap-y-2 mb-2 px-4 py-3 rounded-md", isCurrent ? "bg-brand-soft" : "bg-gray-50")}>
        <div className="min-w-0">
          <p className="flex flex-wrap items-center gap-x-2 text-sm text-textSecondary tabular-nums">
            {order}주차, {toShort(range[0])}~{toShort(range[1])}
            {badge && <span className={cn("px-2 text-sm font-semibold rounded-sm", badge.className)}>{status === "left" ? `${total - done}${unit} 남음` : badge.label}</span>}
            {isOver && <span className="px-2 text-sm font-semibold rounded-sm bg-yellow-100 text-yellow-800">지원 시작 뒤</span>}
          </p>
          <p className={cn("mt-0.5 text-base leading-snug break-keep text-text", status === "planned" ? "font-semibold" : "font-bold")}>{topics.join(" + ")}</p>
        </div>
        <div className={cn("flex items-center gap-3", isCurrent && "pr-14 sm:pr-16")}>
          <span aria-hidden="true" className="flex-1 h-2 rounded-full overflow-hidden bg-gray-200">
            <span className="block h-full rounded-full bg-hero" style={{ width: `${(done / total) * 100}%` }} />
          </span>
          <span className="shrink-0 min-w-[68px] text-sm text-right text-textSecondary tabular-nums">
            <strong className="text-text">{done}</strong>/{total}
            {unit}
          </span>
        </div>
        {isCurrent && <Mascot mood="ready" className="absolute right-3 bottom-0 w-12" />}
      </div>
    </li>
  );
}

/** 지원 준비를 한 주씩, 무엇을 배우는지와 얼마나 했는지 */
export function RoadmapWeeks({ weeks }: { weeks: RoadmapWeek[] }) {
  return (
    <ol aria-label="주차별 계획" className="mt-4 list-none">
      {weeks.map((week, index) => (
        <WeekRow key={week.order} week={week} isLast={index === weeks.length - 1} />
      ))}
    </ol>
  );
}

interface PhaseCardProps {
  order: number;
  title: string;
  /** "12월 28일 ~ 2월 19일" */
  period: string;
  /** 이 단계를 마치는 일. "지원 시작" */
  goal: string;
  isDone: boolean;
  isCurrent: boolean;
  onToggle: () => void;
  children?: ReactNode;
}

/** 합격까지 거치는 큰 단계 하나 */
export function PhaseCard({ order, title, period, goal, isDone, isCurrent, onToggle, children }: PhaseCardProps) {
  return (
    <li aria-current={isCurrent ? "step" : undefined} className="p-5 sm:p-6 bg-surface rounded-lg shadow-card">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className={cn("text-sm font-semibold", isCurrent ? "text-primary" : "text-textSecondary")}>
            {order}단계{isCurrent && ", 지금 여기"}
          </p>
          <h2 className="text-xl font-bold tracking-tight text-text">{title}</h2>
          <p className="mt-0.5 text-sm text-textSecondary tabular-nums">{period}</p>
        </div>
        <button
          type="button"
          role="checkbox"
          aria-checked={isDone}
          aria-label={`${goal} 완료`}
          onClick={onToggle}
          className={cn("flex items-center shrink-0 gap-2 min-h-[44px] px-3 text-sm font-semibold rounded-md border", isDone ? "border-transparent bg-hero text-hero-ink" : "border-border text-text hover:bg-gray-50")}
        >
          <span aria-hidden="true" className={cn("flex items-center justify-center w-5 h-5 rounded-full border-2", isDone ? "border-hero-ink bg-hero-ink text-hero" : "border-gray-400")}>
            {isDone && <AppIcon name="check" size={12} />}
          </span>
          {isDone ? "완료" : "완료 체크"}
        </button>
      </div>
      {children}
    </li>
  );
}
