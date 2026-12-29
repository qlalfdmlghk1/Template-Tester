import { useEffect, useId, useState } from "react";
import AppIcon from "@/shared/ui/atoms/AppIcon/AppIcon";
import AppProgressRing from "@/shared/ui/atoms/AppProgressRing/AppProgressRing";
import { cn } from "@/shared/lib/cn";
import type { Goal } from "@/entities/goal/model/goal.type";
import { formatPercent } from "../model/dailyProgress";
import { MILESTONES, getTrackPosition } from "../model/horizon";
import type { Horizon, HorizonStatus, MidItem } from "../model/horizon";
import { formatDay, getDaysBetween } from "../model/pace";
import type { WeekProgressItem } from "../model/weekProgress";
import { Mascot } from "./Mascot";
import { ProgressTiles } from "./ProgressTiles";
import { WeekProgress } from "./WeekProgress";
import { useGoalMotion } from "./useGoalMotion";

interface GoalPlanProps {
  todayKey: string;
  goal: Goal;
  horizons: Horizon[];
  weekItems: WeekProgressItem[];
  midItems: MidItem[];
  onChangeGoal: (patch: Partial<Goal>) => Promise<void>;
}

const BADGES: Record<HorizonStatus, { label: string; className: string }> = {
  onTrack: { label: "잘 가고 있어요", className: "bg-brand-soft text-brand-ink" },
  ahead: { label: "빨라요", className: "bg-green-100 text-green-800" },
  behind: { label: "밀렸어요", className: "bg-yellow-100 text-yellow-800" },
  done: { label: "다 했어요", className: "bg-green-100 text-green-800" },
};

function GoalText({ text, onSave }: { text: string; onSave: (text: string) => Promise<void> }) {
  const id = useId();
  const [draft, setDraft] = useState<string | null>(null);

  if (draft === null && text) {
    return (
      <div className="flex items-start justify-between gap-3">
        <h2 className="min-w-0 text-2xl sm:text-3xl font-bold leading-snug tracking-tight break-keep">{text}</h2>
        <button type="button" onClick={() => setDraft(text)} className="shrink-0 min-h-[44px] px-4 text-sm font-semibold rounded-md bg-hero-soft">
          고치기
        </button>
      </div>
    );
  }
  return (
    <form
      onSubmit={async (event) => {
        event.preventDefault();
        const next = (draft ?? "").trim();
        if (!next) return;
        try {
          await onSave(next);
          setDraft(null);
        } catch {
          // 실패 안내는 화면이 띄운다. 적던 글은 그대로 둔다
        }
      }}
    >
      <label htmlFor={id} className="block text-lg font-bold">
        언제까지, 어디에 가고 싶어요?
      </label>
      <div className="flex flex-col sm:flex-row gap-2 mt-3">
        <input
          id={id}
          value={draft ?? ""}
          maxLength={60}
          placeholder="예: 상반기 안에 가고 싶은 회사 합격"
          onChange={(event) => setDraft(event.target.value)}
          className="flex-1 min-w-0 min-h-[48px] px-4 text-base rounded-md bg-surface text-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        />
        <button type="submit" disabled={!draft?.trim()} className="min-h-[48px] px-6 text-base font-bold rounded-md bg-surface text-primary disabled:opacity-60">
          저장
        </button>
      </div>
    </form>
  );
}

/** 지금부터 장기 목표까지의 길. 지우개가 오늘 자리에 서 있다 */
function Track({ todayKey, doneIds, isBehind, onToggle }: { todayKey: string; doneIds: string[]; isBehind: boolean; onToggle: (id: string, target: HTMLElement) => void }) {
  const [cheer, setCheer] = useState<{ count: number; text: string } | null>(null);
  const position = getTrackPosition(todayKey);
  const isAllDone = MILESTONES.every(({ id }) => doneIds.includes(id));
  const next = MILESTONES.find(({ id }) => !doneIds.includes(id));
  const daysLeft = next ? getDaysBetween(todayKey, next.dateKey) : 0;
  const cheers = [...(next && daysLeft > 0 ? [`${next.label}까지 ${daysLeft}일!`] : []), "오늘도 한 칸씩!", "천천히 가도 괜찮아요"];

  // 잠깐 웃고 원래 얼굴로 돌아간다
  useEffect(() => {
    if (!cheer) return;
    const timer = setTimeout(() => setCheer(null), 2200);
    return () => clearTimeout(timer);
  }, [cheer]);

  const [tapCount, setTapCount] = useState(0);
  const handleTap = () => {
    setCheer({ count: tapCount, text: cheers[tapCount % cheers.length] });
    setTapCount(tapCount + 1);
  };
  const handleToggle = (id: string, target: HTMLElement) => {
    const isLast = next?.id === id && MILESTONES.filter((each) => !doneIds.includes(each.id)).length === 1;
    setCheer(doneIds.includes(id) ? null : { count: tapCount, text: isLast ? "해냈어요!" : "한 단계 끝!" });
    onToggle(id, target);
  };

  return (
    <div className="mt-11 px-7 sm:px-10">
      <div className="relative pt-14">
        {/* 바깥 칸은 자리, 가운데 칸은 걸어오는 움직임, 안쪽은 통통 튀는 몸이다 */}
        <div className="absolute top-0 z-10 -ml-7" style={{ left: `${position}%` }}>
          <div data-motion="walker">
            <button type="button" onClick={handleTap} aria-label="지우개에게 응원받기" data-motion="body" className="block rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hero-ink">
              <Mascot key={cheer?.count} mood={isAllDone || cheer ? "done" : isBehind ? "focus" : "ready"} className="w-14 h-[52px]" />
            </button>
          </div>
          <p
            role="status"
            className={cn("absolute bottom-full mb-1.5 whitespace-nowrap", position < 30 ? "left-0" : position > 70 ? "right-0" : "left-1/2 -translate-x-1/2")}
          >
            {cheer && <span className="block px-3 py-1.5 text-sm font-semibold rounded-md bg-surface text-text">{cheer.text}</span>}
          </p>
        </div>
        <div aria-hidden="true" className="relative h-2.5 rounded-full bg-hero-soft">
          <span data-motion="bar" className="absolute inset-y-0 left-0 rounded-full bg-hero-ink" style={{ width: `${position}%` }} />
        </div>
        <ol className="relative h-[84px] -mt-[23px] list-none">
          {MILESTONES.map(({ id, label, dateKey }, index) => {
            const isDone = doneIds.includes(id);
            return (
              <li key={id} className="absolute flex flex-col items-center w-24 -translate-x-1/2" style={{ left: `${((index + 1) / MILESTONES.length) * 100}%` }}>
                <button
                  type="button"
                  data-motion="stop"
                  aria-pressed={isDone}
                  aria-label={`${label}, ${formatDay(dateKey)}, 끝냈으면 누르기`}
                  onClick={(event) => handleToggle(id, event.currentTarget)}
                  className={cn("relative flex items-center justify-center w-9 h-9 rounded-full border-[3px] border-hero-ink text-sm font-bold", isDone ? "bg-hero-ink text-hero" : "bg-hero text-hero-ink")}
                >
                  {isDone ? <AppIcon name="check" size={18} /> : index + 1}
                </button>
                <span className="mt-1.5 text-sm font-bold whitespace-nowrap">{label}</span>
                <span className="text-sm whitespace-nowrap">{formatDay(dateKey)}</span>
              </li>
            );
          })}
        </ol>
      </div>
    </div>
  );
}

function HorizonCard({ horizon }: { horizon: Horizon }) {
  const { label, title, period, percent, target, status, note } = horizon;
  const badge = BADGES[status];
  return (
    <li className="flex sm:flex-col items-center gap-4 sm:gap-0 p-4 sm:p-6 bg-surface rounded-lg shadow-card sm:text-center">
      <AppProgressRing value={percent} total={100} target={target} className="order-first sm:order-none w-24 h-24 sm:w-32 sm:h-32 sm:my-5">
        <strong data-motion="count" className="text-xl sm:text-3xl leading-none tracking-tight text-text tabular-nums">{`${formatPercent(Math.round(percent))}%`}</strong>
      </AppProgressRing>
      <div className="min-w-0 sm:order-first">
        <p className="text-sm font-semibold text-primary">{label}</p>
        <h3 className="text-xl font-bold tracking-tight text-text">{title}</h3>
        <p className="text-sm text-textSecondary tabular-nums">{period}</p>
        <div className="mt-2 sm:hidden">
          <span className={cn("inline-block px-2.5 py-1 text-sm font-semibold rounded-sm", badge.className)}>{badge.label}</span>
          <p className="mt-1 text-sm text-text">{note}</p>
        </div>
      </div>
      <div className="hidden sm:block">
        <span className={cn("inline-block px-2.5 py-1 text-sm font-semibold rounded-sm", badge.className)}>{badge.label}</span>
        <p className="mt-2 text-base text-text">{note}</p>
      </div>
    </li>
  );
}

const getHeadline = (horizons: Horizon[]) => {
  const late = horizons.filter(({ status }) => status === "behind").map(({ id }) => id);
  if (late.length === 0) return "목표를 향해 잘 가고 있어요";
  return late.includes("mid") || late.includes("long") ? "조금 더 서둘러야 해요" : "이번 주만 따라잡으면 돼요";
};

/** 단기, 중기, 장기 목표를 향해 잘 가고 있는지 한 화면에서 본다 */
export function GoalPlan({ todayKey, goal, horizons, weekItems, midItems, onChangeGoal }: GoalPlanProps) {
  const isBehind = horizons.some(({ status }) => status === "behind");
  const { rootRef, isWaiting, finish, celebrate } = useGoalMotion(todayKey);

  const toggle = (id: string, target: HTMLElement) => {
    const isDone = goal.doneIds.includes(id);
    finish();
    if (!isDone) celebrate(target);
    onChangeGoal({ doneIds: isDone ? goal.doneIds.filter((each) => each !== id) : [...goal.doneIds, id] }).catch(() => undefined);
  };

  return (
    <div
      ref={rootRef}
      className={cn("flex flex-col gap-3 sm:gap-4", isWaiting && "[&_[data-ring=value]]:opacity-0 [&_[data-motion=count]]:opacity-0 [&_[data-motion=walker]]:opacity-0 [&_[data-motion=stop]]:opacity-0")}
    >
      <section aria-label="장기 목표" className="overflow-hidden p-5 sm:p-7 rounded-lg shadow-card bg-hero text-hero-ink">
        <p className="mb-1 text-sm font-semibold">장기 목표</p>
        <GoalText text={goal.text} onSave={(text) => onChangeGoal({ text })} />
        <Track todayKey={todayKey} doneIds={goal.doneIds} isBehind={isBehind} onToggle={toggle} />
      </section>

      <section aria-label="단기, 중기, 장기">
        <h2 className="mt-3 mb-3 text-xl font-bold tracking-tight text-text">{getHeadline(horizons)}</h2>
        <ol data-motion="rings" className="grid sm:grid-cols-3 gap-3 sm:gap-4 list-none">
          {horizons.map((horizon) => (
            <HorizonCard key={horizon.id} horizon={horizon} />
          ))}
        </ol>
        <p className="mt-3 text-sm text-textSecondary">진한 색은 지금까지 한 만큼, 연한 색은 오늘까지 할 만큼이에요.</p>
      </section>

      <div className="grid lg:grid-cols-2 items-start gap-3 sm:gap-4">
        {weekItems.length > 0 && (
          <div data-motion="rings" className="p-5 bg-surface rounded-lg shadow-card">
            <h2 className="text-lg font-bold tracking-tight text-text">단기: 이번 주에 할 것</h2>
            <WeekProgress items={weekItems} className="mt-4" />
          </div>
        )}
        <div data-motion="rings" className="p-5 bg-surface rounded-lg shadow-card">
          <h2 className="text-lg font-bold tracking-tight text-text">중기: 지원 준비로 할 것</h2>
          <ProgressTiles label="중기 진도" items={midItems} className="mt-4" />
        </div>
      </div>
    </div>
  );
}
