import AppButton from "@/shared/ui/atoms/AppButton/AppButton";
import AppChip from "@/shared/ui/atoms/AppChip/AppChip";
import type { ChipVariant } from "@/shared/ui/atoms/AppChip/AppChip";
import AppIcon from "@/shared/ui/atoms/AppIcon/AppIcon";
import { cn } from "@/shared/lib/cn";
import { WEEKDAY_LABELS, addDaysToDateKey, getWeek, getWeekday, parseDateKey } from "@/shared/lib/date";
import type { DayPlan, DayPlanTask, StudyArea } from "../model/routine";
import { SmileStamp } from "./Mascot";

interface WeekPlanProps {
  /** 월요일부터 일요일까지 */
  plans: DayPlan[];
  todayKey: string;
  /** 앞뒤 주로 옮긴다 (-1, 1) */
  onMove: (amount: number) => void;
  /** 지난 주는 바꿀 수 없어 넘기지 않는다 */
  onEdit?: () => void;
}

const AREAS: Record<StudyArea, { label: string; variant: ChipVariant }> = {
  coding: { label: "코테", variant: "primary" },
  cs: { label: "CS", variant: "success" },
  interview: { label: "면접", variant: "purple" },
  aice: { label: "AICE", variant: "warning" },
};

const EMPTY_TEXT: Record<DayPlan["status"], string> = {
  done: "공부했어요",
  madeUp: "금요일에 채웠어요",
  missed: "쉬어 갔어요",
  off: "쉬는 날",
  planned: "",
};

const formatDay = (dateKey: string) => {
  const { month, day } = parseDateKey(dateKey);
  return `${month}월 ${day}일`;
};

function TaskItem({ task, isPlanned }: { task: DayPlanTask; isPlanned: boolean }) {
  return (
    <li className={cn("flex lg:flex-col items-center lg:items-start gap-2 lg:gap-1.5 rounded-sm", isPlanned && "px-3 py-2.5 bg-surface shadow-card")}>
      {task.area && <AppChip variant={AREAS[task.area].variant}>{AREAS[task.area].label}</AppChip>}
      <span className="flex-1 min-w-0 text-base lg:text-sm font-semibold leading-snug text-text">{task.label}</span>
      {task.minutes !== null && <span className="shrink-0 text-sm lg:text-xs text-textSecondary tabular-nums">{task.minutes}분</span>}
    </li>
  );
}

function DayCell({ plan, isToday }: { plan: DayPlan; isToday: boolean }) {
  const { dateKey, status, isLight, tasks, time } = plan;
  const isFilled = status === "done" || status === "madeUp";
  const isPlanned = status === "planned";

  return (
    <li
      aria-current={isToday ? "date" : undefined}
      className={cn(
        "flex lg:flex-col gap-3 px-3 rounded-md lg:min-h-[260px] lg:py-4",
        isPlanned || isFilled ? "py-3.5" : "py-2",
        isToday ? "bg-brand-soft" : "bg-gray-50",
      )}
    >
      <div className="flex flex-col lg:flex-row items-center lg:justify-between shrink-0 w-10 lg:w-auto lg:min-h-[40px]">
        <span className="flex flex-col lg:flex-row items-center lg:items-baseline lg:gap-1.5">
          <span className={cn("text-base font-bold", isToday ? "text-brand-ink" : isPlanned || isFilled ? "text-text" : "text-textSecondary")}>
            {WEEKDAY_LABELS[getWeekday(dateKey)]}
          </span>
          <span className="text-sm text-textSecondary tabular-nums">{parseDateKey(dateKey).day}</span>
        </span>
        {isToday && <span className="text-xs font-bold text-brand-ink">오늘</span>}
      </div>

      <div className="flex flex-col flex-1 justify-center lg:justify-start min-w-0 gap-2">
        {isFilled && (
          <span className="hidden lg:block w-14 h-14 mx-auto mb-1 rounded-full bg-hero text-hero-ink">
            <SmileStamp />
          </span>
        )}
        {tasks.length > 0 ? (
          <ul className="flex flex-col gap-2 list-none">
            {tasks.map((task, index) => (
              <TaskItem key={index} task={task} isPlanned={isPlanned} />
            ))}
          </ul>
        ) : (
          <p className={cn("text-sm text-textSecondary", isFilled && "lg:text-center")}>{EMPTY_TEXT[status]}</p>
        )}
        {time && (
          <p className="text-sm lg:text-xs lg:mt-auto lg:pt-2 text-textSecondary">
            {time}
            {isLight && ", 10분만 해도 돼요"}
          </p>
        )}
      </div>

      {isFilled && (
        <span className="lg:hidden shrink-0 self-center w-10 h-10 rounded-full bg-hero text-hero-ink">
          <SmileStamp />
        </span>
      )}
    </li>
  );
}

/** 한 주 동안 요일마다 무엇을 할지. 넓은 화면에서는 요일을 옆으로 늘어놓는다 */
export function WeekPlan({ plans, todayKey, onMove, onEdit }: WeekPlanProps) {
  const [monday, sunday] = [plans[0].dateKey, plans[6].dateKey];
  const thisMonday = getWeek(todayKey)[0];
  const title = monday === thisMonday ? "이번 주" : monday === addDaysToDateKey(thisMonday, 7) ? "다음 주" : monday === addDaysToDateKey(thisMonday, -7) ? "지난주" : null;
  const range = `${formatDay(monday)} ~ ${formatDay(sunday)}`;
  const arrowClass = "flex items-center justify-center w-11 h-11 rounded-full text-textSecondary hover:bg-gray-100";

  return (
    <section aria-label="주간 계획" className="p-4 sm:p-5 bg-surface rounded-lg shadow-card">
      <div className="flex items-center justify-between gap-3">
        <div aria-live="polite">
          <h2 className="text-xl font-bold tracking-tight text-text">{title ?? range}</h2>
          {title && <p className="mt-0.5 text-sm text-textSecondary">{range}</p>}
        </div>
        <div className="flex shrink-0 items-center">
          {/* DS 버튼의 display가 hidden보다 우선해 감싸서 숨긴다 */}
          {onEdit && (
            <div className="hidden sm:block">
              <AppButton variant="outline" color="gray" className="mr-1" onClick={onEdit}>
                계획 바꾸기
              </AppButton>
            </div>
          )}
          <button type="button" aria-label="이전 주" className={arrowClass} onClick={() => onMove(-1)}>
            <AppIcon name="chevron-left" size={18} />
          </button>
          <button type="button" aria-label="다음 주" className={cn(arrowClass, "-mr-2")} onClick={() => onMove(1)}>
            <AppIcon name="chevron-right" size={18} />
          </button>
        </div>
      </div>

      <ol className="flex flex-col lg:grid lg:grid-cols-7 gap-2 mt-4 list-none">
        {plans.map((plan) => (
          <DayCell key={plan.dateKey} plan={plan} isToday={plan.dateKey === todayKey} />
        ))}
      </ol>

      {onEdit && (
        <div className="mt-4 sm:hidden">
          <AppButton variant="outline" color="gray" size="lg" className="w-full" onClick={onEdit}>
            계획 바꾸기
          </AppButton>
        </div>
      )}
    </section>
  );
}
