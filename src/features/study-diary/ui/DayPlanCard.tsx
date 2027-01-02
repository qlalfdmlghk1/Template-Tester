import { useState } from "react";
import AppIcon from "@/shared/ui/atoms/AppIcon/AppIcon";
import { cn } from "@/shared/lib/cn";
import { WEEKDAY_LABELS, getWeekday, parseDateKey } from "@/shared/lib/date";
import type { StudySession } from "@/entities/study-day/model/study-day.type";
import { formatMinutes } from "../model/routine";
import type { DayPlan } from "../model/routine";
import { Hero } from "./Hero";
import type { HeroTone } from "./Hero";
import { ProblemList } from "./ProblemList";
import { RestStamp, SmileStamp } from "./Mascot";
import type { MascotMood } from "./Mascot";

interface DayPlanCardProps {
  plan: DayPlan;
  solvedUrls?: ReadonlySet<string>;
  onBackToToday: () => void;
  /** 못 한 날에 하기로 했던 공부 */
  planned?: PastStudy;
  /** 했는데 적지 못한 공부를 적는다 */
  onRecord?: (study: PastStudy) => void;
  /** 나중에 적은 기록을 지운다 */
  onUndoRecord?: () => void;
}

type PastStudy = Pick<StudySession, "kind" | "label">;

/** 계획과 다른 공부를 했을 때 고를 것 */
const OTHER_STUDIES: PastStudy[] = [
  { kind: "new", label: "새 코테 풀기" },
  { kind: "retry", label: "코테 오답 풀기" },
  { kind: "light", label: "JS 문법 공부하기" },
  { kind: "cs", label: "CS 공부하기" },
  { kind: "explain", label: "면접 대비하기" },
];

interface DayView {
  mood: MascotMood;
  tone: HeroTone;
  eyebrow: string;
  title: string;
  detail?: string;
}

const PAST_VIEWS: Record<Exclude<DayPlan["status"], "planned">, DayView> = {
  done: { mood: "done", tone: "solid", eyebrow: "학습한 날", title: "해냈어요!" },
  madeUp: { mood: "done", tone: "solid", eyebrow: "채운 날", title: "금요일에 채웠어요!" },
  missed: { mood: "rest", tone: "muted", eyebrow: "학습하지 않은 날", title: "쉬어 갔어요", detail: "했는데 못 적었으면 지금 적어도 돼요" },
  off: { mood: "rest", tone: "muted", eyebrow: "쉬는 날", title: "푹 쉬는 날이에요" },
};

function getView({ dateKey, status, isLight, tasks, time }: DayPlan): DayView {
  if (status !== "planned") return PAST_VIEWS[status];
  const total = tasks.reduce((sum, { minutes }) => sum + (minutes ?? 0), 0);
  return {
    mood: "ready",
    tone: "soft",
    eyebrow: `${time}, 모두 ${formatMinutes(total)}`,
    title: `${WEEKDAY_LABELS[getWeekday(dateKey)]}요일 학습`,
    detail: isLight ? "10분만 해도 돼요" : undefined,
  };
}

/** 오늘이 아닌 날의 카드. 했는지, 쉬었는지, 앞으로 할 날인지를 색과 표정으로 구분한다 */
export function DayPlanCard({ plan, solvedUrls, onBackToToday, planned, onRecord, onUndoRecord }: DayPlanCardProps) {
  const [isPicking, setIsPicking] = useState(false);
  const view = getView(plan);
  const isDone = plan.status === "done";
  const canRecord = plan.status === "missed" && planned && onRecord;
  const subButton = cn("flex-1 min-h-[52px] px-3 text-base whitespace-nowrap font-semibold rounded-md", view.tone === "solid" ? "bg-hero-soft text-hero-ink" : "bg-surface text-text");

  return (
    <Hero
      {...view}
      ariaLabel={`${parseDateKey(plan.dateKey).day}일 학습`}
      steps={
        plan.tasks.length > 0 ? (
          <ul className={cn("mt-4 p-1.5 rounded-md list-none", isDone ? "bg-hero-soft" : "bg-surface")}>
            {plan.tasks.map(({ label, detail, problems, minutes }, index) => (
              <li key={index} className="flex items-center gap-3 min-h-[48px] px-3 text-base">
                <span
                  className={cn(
                    "flex items-center justify-center shrink-0 w-6 h-6 rounded-full border-2",
                    isDone ? "border-hero-ink bg-hero-ink text-hero" : "border-gray-300",
                  )}
                >
                  {isDone && <AppIcon name="check" size={16} />}
                </span>
                <div className="flex-1 min-w-0 py-2 font-semibold">
                  {label}
                  {detail && <span className="block text-sm font-normal">{detail}</span>}
                  {problems && <div className="font-normal"><ProblemList problems={problems} solvedUrls={solvedUrls} /></div>}
                </div>
                {minutes !== null && <span className="shrink-0 text-sm tabular-nums">{minutes}분</span>}
              </li>
            ))}
          </ul>
        ) : canRecord ? (
          <p className="mt-4 p-4 rounded-md bg-surface text-base">
            하기로 한 것: <span className="font-semibold">{planned.label}</span>
          </p>
        ) : (
          <div className={cn("w-24 h-24 m-auto rounded-full", view.tone === "solid" ? "bg-hero-soft" : "bg-surface text-gray-400")}>
            {view.tone === "solid" ? <SmileStamp /> : <RestStamp />}
          </div>
        )
      }
    >
      {canRecord && (
        <button type="button" onClick={() => onRecord(planned)} className="flex-1 min-h-[52px] px-3 text-base whitespace-nowrap font-bold rounded-md bg-primary text-surface">
          이거 했어요
        </button>
      )}
      <button
        type="button"
        onClick={onBackToToday}
        className={cn("flex-1 min-h-[52px] px-3 text-base whitespace-nowrap font-bold rounded-md text-primary", view.tone === "solid" ? "bg-white" : "bg-surface")}
      >
        오늘 보기
      </button>
      {onUndoRecord && (
        <button type="button" onClick={onUndoRecord} className={subButton}>
          기록 지우기
        </button>
      )}
      {canRecord && (
        <button type="button" aria-expanded={isPicking} onClick={() => setIsPicking((prev) => !prev)} className={subButton}>
          다른 것 했어요
        </button>
      )}
      {canRecord && isPicking && (
        <ul className="basis-full mt-1 px-4 py-1 rounded-md bg-surface list-none">
          {OTHER_STUDIES.filter(({ label }) => label !== planned.label).map((study) => (
            <li key={study.label}>
              <button type="button" onClick={() => onRecord(study)} className="w-full min-h-[48px] py-2 text-left text-base">
                {study.label}
              </button>
            </li>
          ))}
        </ul>
      )}
    </Hero>
  );
}
