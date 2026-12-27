import AppIcon from "@/shared/ui/atoms/AppIcon/AppIcon";
import { cn } from "@/shared/lib/cn";
import { WEEKDAY_LABELS, getWeekday, parseDateKey } from "@/shared/lib/date";
import { formatMinutes } from "../model/routine";
import type { DayAvailability } from "@/entities/study-day/model/study-day.type";
import type { DayPlan } from "../model/routine";
import { AvailabilityPicker } from "./AvailabilityPicker";
import { Hero } from "./Hero";
import type { HeroTone } from "./Hero";
import { ProblemList } from "./ProblemList";
import { RestStamp, SmileStamp } from "./Mascot";
import type { MascotMood } from "./Mascot";

interface DayPlanCardProps {
  plan: DayPlan;
  solvedUrls?: ReadonlySet<string>;
  availability: DayAvailability;
  /** 아직 오지 않은 날에만 넘긴다 */
  onChangeAvailability?: (value: DayAvailability) => void;
  onBackToToday: () => void;
}

interface DayView {
  mood: MascotMood;
  tone: HeroTone;
  eyebrow: string;
  title: string;
  detail?: string;
}

const PAST_VIEWS: Record<Exclude<DayPlan["status"], "planned">, DayView> = {
  done: { mood: "done", tone: "solid", eyebrow: "공부한 날", title: "해냈어요!" },
  madeUp: { mood: "done", tone: "solid", eyebrow: "채운 날", title: "금요일에 채웠어요!" },
  missed: { mood: "rest", tone: "muted", eyebrow: "공부하지 않은 날", title: "쉬어 갔어요", detail: "괜찮아요, 다시 이어서 하면 돼요" },
  off: { mood: "rest", tone: "muted", eyebrow: "쉬는 날", title: "푹 쉬는 날이에요" },
};

function getView({ dateKey, status, isLight, tasks, time }: DayPlan): DayView {
  if (status !== "planned") return PAST_VIEWS[status];
  const total = tasks.reduce((sum, { minutes }) => sum + (minutes ?? 0), 0);
  return {
    mood: "ready",
    tone: "soft",
    eyebrow: `${time}, 모두 ${formatMinutes(total)}`,
    title: `${WEEKDAY_LABELS[getWeekday(dateKey)]}요일에 할 일`,
    detail: isLight ? "10분만 해도 돼요" : undefined,
  };
}

/** 오늘이 아닌 날의 카드. 했는지, 쉬었는지, 앞으로 할 날인지를 색과 표정으로 구분한다 */
export function DayPlanCard({ plan, solvedUrls, availability, onChangeAvailability, onBackToToday }: DayPlanCardProps) {
  const view = getView(plan);
  const isDone = plan.status === "done";

  return (
    <Hero
      {...view}
      ariaLabel={`${parseDateKey(plan.dateKey).day}일 할 일`}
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
        ) : (
          <div className={cn("w-24 h-24 m-auto rounded-full", view.tone === "solid" ? "bg-hero-soft" : "bg-surface text-gray-400")}>
            {view.tone === "solid" ? <SmileStamp /> : <RestStamp />}
          </div>
        )
      }
    >
      <button
        type="button"
        onClick={onBackToToday}
        className={cn("w-full sm:w-auto min-h-[52px] px-7 text-base font-bold rounded-md text-primary", view.tone === "solid" ? "bg-white" : "bg-surface")}
      >
        오늘 보기
      </button>
      {onChangeAvailability && (
        <div role="group" aria-label="이날을 어떻게 보낼까요?" className="w-full sm:w-auto sm:ml-auto">
          <AvailabilityPicker value={availability} onChange={onChangeAvailability} />
        </div>
      )}
    </Hero>
  );
}
