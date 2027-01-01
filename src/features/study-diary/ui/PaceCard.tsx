import AppIcon from "@/shared/ui/atoms/AppIcon/AppIcon";
import { cn } from "@/shared/lib/cn";
import { CODING_END } from "../model/codingPlan";
import { formatDay } from "../model/pace";
import type { DailyProgress } from "../model/dailyProgress";
import type { Outlook } from "../model/outlook";
import { DailyGains } from "./DailyGains";
import { PaceOutlook } from "./PaceOutlook";
import { GoalJourney } from "./GoalJourney";
import type { Pace, PaceStatus } from "../model/pace";

interface PaceCardProps {
  pace: Pace;
  outlook: Outlook | null;
  progress: DailyProgress;
  todayKey: string;
  /** 날마다 푼 문제를 그린 그래프로 간다 */
  onDetail?: () => void;
}

const BADGES: Record<PaceStatus, { label: string; className: string }> = {
  onTrack: { label: "계획대로", className: "bg-brand-soft text-brand-ink" },
  ahead: { label: "빨라요", className: "bg-green-100 text-green-800" },
  behind: { label: "느려요", className: "bg-yellow-100 text-yellow-800" },
  done: { label: "다 했어요", className: "bg-green-100 text-green-800" },
};

/** 1차 목표까지 얼마나 왔는지 보여주고, 이대로 가면 언제 끝나는지 알려준다 */
export function PaceCard({ pace, outlook, progress, todayKey, onDetail }: PaceCardProps) {
  const { status, title, finishOn, lateDays, attendance } = pace;
  const badge = BADGES[status];
  const lateText = lateDays > 0 ? `${lateDays}일 늦게 끝나요` : lateDays < 0 ? `${-lateDays}일 일찍 끝나요` : "딱 맞게 끝나요";

  return (
    <section aria-label="계획과 비교" className="p-5 bg-surface rounded-lg shadow-card">
      <div className="flex items-start justify-between gap-3">
        <h2 className="text-lg font-bold leading-snug tracking-tight text-text">{title}</h2>
        <span className={cn("shrink-0 px-2.5 py-1 text-sm font-semibold rounded-sm", badge.className)}>{badge.label}</span>
      </div>

      <div className="mt-5">
        <GoalJourney progress={progress} todayKey={todayKey} />
      </div>

      <div className="mt-6">
        <DailyGains progress={progress} todayKey={todayKey} />
      </div>

      {outlook && <PaceOutlook outlook={outlook} className="mt-5 pt-5 border-t border-border" />}

      <dl className="mt-4 divide-y divide-border border-t border-border text-base text-text">
        <div className="flex flex-wrap justify-between gap-x-3 py-2.5">
          <dt>목표 {formatDay(CODING_END)}</dt>
          <dd className="font-semibold">{finishOn ? lateText : "다 끝났어요"}</dd>
        </div>
        <div className="flex flex-wrap justify-between gap-x-3 py-2.5">
          <dt>최근 2주</dt>
          <dd className="font-semibold tabular-nums">{attendance.planned > 0 ? `하기로 한 ${attendance.planned}일 중 ${attendance.done}일 했어요` : "오늘부터 세요"}</dd>
        </div>
      </dl>

      {onDetail && (
        <button type="button" onClick={onDetail} className="flex items-center gap-1 min-h-[44px] -mb-2 text-base font-semibold text-primary">
          그래프로 보기
          <AppIcon name="chevron-right" size={16} />
        </button>
      )}
    </section>
  );
}
