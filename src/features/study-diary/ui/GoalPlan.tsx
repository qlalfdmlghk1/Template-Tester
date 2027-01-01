import { useId, useState } from "react";
import AppButton from "@/shared/ui/atoms/AppButton/AppButton";
import { cn } from "@/shared/lib/cn";
import { addDaysToDateKey } from "@/shared/lib/date";
import type { Goal } from "@/entities/goal/model/goal.type";
import { formatPercent } from "../model/dailyProgress";
import { MILESTONES } from "../model/horizon";
import type { Climb, MidItem } from "../model/horizon";
import { PLAN_START, formatDay } from "../model/pace";
import type { Pace } from "../model/pace";
import type { RoadmapWeek } from "../model/roadmap";
import { ProgressTiles } from "./ProgressTiles";
import { PhaseCard, RoadmapWeeks } from "./Roadmap";

interface GoalPlanProps {
  climb: Climb;
  goal: Goal;
  pace: Pace;
  weeks: RoadmapWeek[];
  midItems: MidItem[];
  onChangeGoal: (patch: Partial<Goal>) => Promise<void>;
}

/** 단계마다 하는 일. 지원 준비는 주차별 계획으로 보여준다 */
const PHASES: Record<(typeof MILESTONES)[number]["id"], { title: string; works: string[] }> = {
  apply: { title: "지원 준비", works: [] },
  aice: { title: "AICE 시험 준비", works: ["주말마다 모델링과 전처리 연습", "평일에는 코테와 면접 이어서 하기", "공고가 뜨면 지원하기"] },
  offer: { title: "지원과 면접", works: ["공고가 뜨면 지원하기", "면접이 잡히면 기업별 답변 연습", "코테와 CS 감 유지하기"] },
};

function GoalText({ text, onSave }: { text: string; onSave: (text: string) => Promise<void> }) {
  const id = useId();
  const [draft, setDraft] = useState<string | null>(null);

  if (draft === null) {
    return (
      <div className="flex items-center justify-between gap-3">
        <h2 className={cn("min-w-0 text-xl sm:text-2xl font-bold leading-snug tracking-tight break-keep", text ? "text-text" : "text-textSecondary")}>{text || "목표를 아직 적지 않았어요"}</h2>
        <AppButton variant="outline" color="gray" size="sm" className="shrink-0" onClick={() => setDraft(text)}>
          {text ? "수정" : "목표 작성"}
        </AppButton>
      </div>
    );
  }
  return (
    <form
      onSubmit={async (event) => {
        event.preventDefault();
        const next = draft.trim();
        if (!next) return;
        try {
          await onSave(next);
          setDraft(null);
        } catch {
          // 실패 안내는 화면이 띄운다. 적던 글은 그대로 둔다
        }
      }}
    >
      <label htmlFor={id} className="block text-base font-bold text-text">
        언제까지, 어디에 가고 싶어요?
      </label>
      <div className="flex gap-2 mt-2">
        <input
          id={id}
          autoFocus
          value={draft}
          maxLength={60}
          placeholder="예: 상반기 안에 목표 기업 합격"
          onChange={(event) => setDraft(event.target.value)}
          className="flex-1 min-w-0 min-h-[44px] px-4 text-base rounded-md border border-border bg-surface text-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        />
        <AppButton type="submit" disabled={!draft.trim()}>
          저장
        </AppButton>
      </div>
    </form>
  );
}

/** 지금 몇 단계이고, 얼마나 왔고, 며칠 남았는지 */
function GoalSummary({ climb, pace }: { climb: Climb; pace: Pace }) {
  const { index, milestone, isAllDone, percent, target, daysLeft } = climb;
  if (isAllDone) return <p className="mt-4 text-lg font-bold text-primary">모든 단계를 완료했어요!</p>;
  const days = daysLeft === 0 ? "D-Day" : daysLeft > 0 ? `D-${daysLeft}` : `D+${-daysLeft}`;
  return (
    <div className="mt-5">
      <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-1">
        <p className="text-base text-text">
          {index + 1}단계 <strong>{PHASES[milestone.id].title}</strong> <strong className="text-2xl text-primary tabular-nums">{formatPercent(percent)}%</strong>
        </p>
        <p className="text-base text-textSecondary tabular-nums">
          {milestone.label}까지 <strong className="text-2xl text-text">{days}</strong>
        </p>
      </div>
      {/* 진한 색은 한 만큼, 세로줄은 계획대로라면 오늘까지 할 만큼 */}
      <div role="img" aria-label={`달성률 ${formatPercent(percent)}%, 오늘까지 계획 ${formatPercent(target)}%`} className="relative h-3 mt-3 rounded-full bg-gray-200">
        <span className="block h-full rounded-full bg-hero" style={{ width: `${percent}%` }} />
        <span className="absolute -inset-y-1 w-0.5 rounded-full bg-text" style={{ left: `${target}%` }} />
      </div>
      <p className="mt-2.5 text-sm text-textSecondary">
        {index === 0 ? `${pace.title}. ` : ""}세로줄은 오늘까지의 계획이에요.
      </p>
    </div>
  );
}

/** 합격까지 무엇을 언제 하는지, 지금 어디까지 왔는지 */
export function GoalPlan({ climb, goal, pace, weeks, midItems, onChangeGoal }: GoalPlanProps) {
  const toggle = (id: string) => {
    const isDone = goal.doneIds.includes(id);
    onChangeGoal({ doneIds: isDone ? goal.doneIds.filter((each) => each !== id) : [...goal.doneIds, id] }).catch(() => undefined);
  };

  return (
    <div className="flex flex-col gap-3 sm:gap-4">
      <section aria-label="나의 목표" className="p-5 sm:p-6 bg-surface rounded-lg shadow-card">
        <p className="mb-1 text-sm font-semibold text-primary">나의 목표</p>
        <GoalText text={goal.text} onSave={(text) => onChangeGoal({ text })} />
        <GoalSummary climb={climb} pace={pace} />
      </section>

      <ol aria-label="합격까지의 단계" className="flex flex-col gap-3 sm:gap-4 list-none">
        {MILESTONES.map(({ id, label, dateKey }, index) => {
          const { title, works } = PHASES[id];
          const from = index === 0 ? PLAN_START : index === 1 ? MILESTONES[0].dateKey : addDaysToDateKey(MILESTONES[index - 1].dateKey, 1);
          const to = index === 0 ? addDaysToDateKey(dateKey, -1) : dateKey;
          const isCurrent = !climb.isAllDone && index === climb.index;
          return (
            <PhaseCard key={id} order={index + 1} title={title} period={`${formatDay(from)} ~ ${formatDay(to)}`} goal={label} isDone={goal.doneIds.includes(id)} isCurrent={isCurrent} onToggle={() => toggle(id)}>
              {id === "apply" ? (
                <>
                  {isCurrent && <ProgressTiles label="지원 준비 진도" items={midItems} isCompact className="mt-4" />}
                  <RoadmapWeeks weeks={weeks} />
                </>
              ) : (
                <ul className="flex flex-col sm:flex-row sm:flex-wrap gap-2 mt-4 list-none">
                  {works.map((work) => (
                    <li key={work} className="px-3.5 py-2.5 text-base rounded-md bg-gray-50 text-text">
                      {work}
                    </li>
                  ))}
                </ul>
              )}
            </PhaseCard>
          );
        })}
      </ol>
    </div>
  );
}
