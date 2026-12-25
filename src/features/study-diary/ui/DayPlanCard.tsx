import { WEEKDAY_LABELS, getWeekday, parseDateKey } from "@/shared/lib/date";
import { formatMinutes } from "../model/routine";
import type { DayPlan } from "../model/routine";
import { RestStamp, SmileStamp } from "./Mascot";
import { EMPTY_TEXT } from "./planStyle";
import { TaskCard } from "./TaskCard";

interface DayPlanCardProps {
  plan: DayPlan;
  onBackToToday: () => void;
}

/** 오늘이 아닌 날을 골랐을 때 그날 할 일이나 한 일을 보여준다 */
export function DayPlanCard({ plan: { dateKey, status, isLight, tasks, time }, onBackToToday }: DayPlanCardProps) {
  const isPlanned = status === "planned";
  const isFilled = status === "done" || status === "madeUp";
  const total = tasks.reduce((sum, { minutes }) => sum + (minutes ?? 0), 0);
  const title = isPlanned ? `${WEEKDAY_LABELS[getWeekday(dateKey)]}요일에 할 일` : EMPTY_TEXT[status];
  const detail = isPlanned ? [time, `모두 ${formatMinutes(total)}`, isLight && "10분만 해도 돼요"].filter(Boolean).join(", ") : null;

  return (
    <section aria-label={`${parseDateKey(dateKey).day}일 할 일`} className="p-5 sm:p-6 bg-surface rounded-lg shadow-card">
      <div className="flex items-center gap-3">
        {!isPlanned && (
          <span className={isFilled ? "shrink-0 w-11 h-11 rounded-full bg-hero text-hero-ink" : "shrink-0 w-11 h-11 rounded-full bg-gray-100 text-gray-400"}>
            {isFilled ? <SmileStamp /> : <RestStamp />}
          </span>
        )}
        <div className="flex-1 min-w-0">
          <h2 className="text-xl font-bold tracking-tight text-text">{title}</h2>
          {detail && <p className="mt-0.5 text-sm text-textSecondary">{detail}</p>}
        </div>
        <button type="button" onClick={onBackToToday} className="shrink-0 min-h-[44px] px-2 text-sm font-semibold text-primary">
          오늘 보기
        </button>
      </div>
      {tasks.length > 0 && (
        <ul className="flex flex-col gap-2 mt-4 list-none">
          {tasks.map((task, index) => (
            <TaskCard key={index} task={task} />
          ))}
        </ul>
      )}
    </section>
  );
}
