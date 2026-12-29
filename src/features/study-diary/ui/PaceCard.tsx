import AppButton from "@/shared/ui/atoms/AppButton/AppButton";
import AppIcon from "@/shared/ui/atoms/AppIcon/AppIcon";
import { cn } from "@/shared/lib/cn";
import { CODING_END } from "../model/codingPlan";
import { PLAN_START, formatDay, getDaysBetween } from "../model/pace";
import type { DailyProgress } from "../model/dailyProgress";
import { DailyGains } from "./DailyGains";
import type { Pace, PacePhase, PaceStatus } from "../model/pace";

interface PaceCardProps {
  pace: Pace;
  progress: DailyProgress;
  todayKey: string;
  /** 덜 중요한 문제를 빼면 끝나는 날과 그 수 */
  trim: { count: number; finishOn: string | null };
  onTrim: () => void;
  /** 날마다 푼 문제를 그린 그래프로 간다 */
  onDetail?: () => void;
}

const BADGES: Record<PaceStatus, { label: string; className: string }> = {
  onTrack: { label: "계획대로", className: "bg-brand-soft text-brand-ink" },
  ahead: { label: "빨라요", className: "bg-green-100 text-green-800" },
  behind: { label: "느려요", className: "bg-yellow-100 text-yellow-800" },
  done: { label: "다 했어요", className: "bg-green-100 text-green-800" },
};

const PHASE_STYLES: Record<PacePhase["id"], string> = { js: "bg-yellow-400", coding: "bg-hero" };

/** 처음 계획과 지금 예상을 위아래 막대로 견주고, 이대로 가면 언제 끝나는지 알려준다 */
export function PaceCard({ pace, progress, todayKey, trim, onTrim, onDetail }: PaceCardProps) {
  const { status, title, phases, finishOn, lateDays, attendance, realisticOn } = pace;
  const badge = BADGES[status];
  const start = [PLAN_START, ...phases.map(({ expected }) => expected[0])].sort()[0];
  const end = [CODING_END, todayKey, ...phases.flatMap(({ planned, expected }) => [planned[1], expected[1]])].sort().at(-1)!;
  const total = getDaysBetween(start, end) + 1;
  /** 그날이 시작하는 자리 (%) */
  const getLeft = (dateKey: string) => (getDaysBetween(start, dateKey) / total) * 100;
  const getBar = ([from, to]: [string, string]) => ({ left: `${getLeft(from)}%`, width: `${((getDaysBetween(from, to) + 1) / total) * 100}%` });

  const rows: { label: string; isPlan: boolean; end: string }[] = [
    { label: "처음 계획", isPlan: true, end: phases[1].planned[1] },
    { label: "지금 예상", isPlan: false, end: phases[1].expected[1] },
  ];
  const lateText = lateDays > 0 ? `목표보다 ${lateDays}일 늦어요` : lateDays < 0 ? `목표보다 ${-lateDays}일 빨라요` : "목표한 날에 끝나요";

  return (
    <section aria-label="계획과 비교" className="p-5 bg-surface rounded-lg shadow-card">
      <div className="flex items-start justify-between gap-3">
        <h2 className="text-lg font-bold leading-snug tracking-tight text-text">{title}</h2>
        <span className={cn("shrink-0 px-2.5 py-1 text-sm font-semibold rounded-sm", badge.className)}>{badge.label}</span>
      </div>

      <div className="mt-4">
        <DailyGains progress={progress} todayKey={todayKey} />
      </div>

      <div className="mt-5 pt-5 border-t border-border">
        {rows.map(({ label, isPlan, end: rowEnd }) => (
          <div key={label} className="mt-3 first:mt-0">
            <p className="flex justify-between gap-3 text-sm text-textSecondary">
              <span>{label}</span>
              <span className="tabular-nums">{formatDay(rowEnd)}에 끝</span>
            </p>
            <div aria-hidden="true" className="relative h-4 mt-1 rounded-sm bg-gray-100">
              {phases.map(({ id, planned, expected }) => (
                <span key={id} className={cn("absolute inset-y-0 rounded-sm border-r-2 border-surface", PHASE_STYLES[id], isPlan && "opacity-40")} style={getBar(isPlan ? planned : expected)} />
              ))}
              <span className="absolute -inset-y-1 w-0.5 bg-text" style={{ left: `${getLeft(todayKey)}%` }} />
              <span className="absolute -inset-y-1 border-l-2 border-dashed border-primary" style={{ left: `${getLeft(CODING_END) + 100 / total}%` }} />
            </div>
          </div>
        ))}
        <ul className="flex flex-wrap gap-x-4 gap-y-1 mt-3 list-none text-sm text-textSecondary">
          {phases.map(({ id, label }) => (
            <li key={id} className="flex items-center gap-1.5">
              <span aria-hidden="true" className={cn("w-2.5 h-2.5 rounded-full", PHASE_STYLES[id])} />
              {label}
            </li>
          ))}
          <li className="flex items-center gap-1.5">
            <span aria-hidden="true" className="w-0.5 h-3.5 bg-text" />
            오늘
          </li>
          <li className="flex items-center gap-1.5">
            <span aria-hidden="true" className="h-3.5 border-l-2 border-dashed border-primary" />
            목표 {formatDay(CODING_END)}
          </li>
        </ul>
      </div>

      <dl className="mt-4 divide-y divide-border border-t border-border text-base text-text">
        <div className="flex flex-wrap justify-between gap-x-3 py-2.5">
          <dt>계획대로 하면</dt>
          <dd className="font-semibold">{finishOn ? `${formatDay(finishOn)}, ${lateText}` : "다 끝났어요"}</dd>
        </div>
        {realisticOn && (
          <div className="flex flex-wrap justify-between gap-x-3 py-2.5">
            <dt>지금 속도로 하면</dt>
            <dd className="font-semibold">{formatDay(realisticOn)}에 끝나요</dd>
          </div>
        )}
        <div className="flex flex-wrap justify-between gap-x-3 py-2.5">
          <dt>최근 2주</dt>
          <dd className="font-semibold tabular-nums">{attendance.planned > 0 ? `하기로 한 ${attendance.planned}일 중 ${attendance.done}일 했어요` : "오늘부터 세요"}</dd>
        </div>
      </dl>

      {finishOn && lateDays > 0 && trim.count > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 mt-2 p-4 rounded-md bg-brand-soft">
          <p className="flex-1 min-w-[11rem] text-base text-text">
            덜 중요한 {trim.count}문제를 빼면 {trim.finishOn ? `${formatDay(trim.finishOn)}에 끝나요.` : "바로 끝나요."}
          </p>
          <AppButton size="sm" onClick={onTrim}>
            {trim.count}문제 빼기
          </AppButton>
        </div>
      )}
      {onDetail && (
        <button type="button" onClick={onDetail} className="flex items-center gap-1 min-h-[44px] -mb-2 text-base font-semibold text-primary">
          그래프로 보기
          <AppIcon name="chevron-right" size={16} />
        </button>
      )}
    </section>
  );
}
