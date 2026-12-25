import AppButton from "@/shared/ui/atoms/AppButton/AppButton";
import AppIcon from "@/shared/ui/atoms/AppIcon/AppIcon";
import { cn } from "@/shared/lib/cn";
import { WEEKDAY_LABELS, addDaysToDateKey, getWeek, getWeekday, parseDateKey } from "@/shared/lib/date";
import { formatMinutes, getPlannedMinutes } from "../model/routine";
import type { DayPlan, DayPlanTask, StudyArea } from "../model/routine";
import { RestStamp, SmileStamp } from "./Mascot";

interface WeekPlanProps {
  /** 월요일부터 일요일까지 */
  plans: DayPlan[];
  todayKey: string;
  /** 앞뒤 주로 옮긴다 (-1, 1) */
  onMove: (amount: number) => void;
  /** 지난 주는 바꿀 수 없어 넘기지 않는다 */
  onEdit?: () => void;
}

interface AreaStyle {
  label: string;
  /** 할 일 카드의 바탕과 분야 이름 */
  card: string;
  text: string;
  /** 시간 막대 */
  bar: string;
}

const AREAS: Record<StudyArea, AreaStyle> = {
  coding: { label: "코테", card: "bg-brand-soft", text: "text-brand-ink", bar: "bg-hero" },
  cs: { label: "CS", card: "bg-green-100", text: "text-green-800", bar: "bg-green-400" },
  interview: { label: "면접", card: "bg-purple-100", text: "text-purple-700", bar: "bg-purple-400" },
  aice: { label: "AICE", card: "bg-yellow-100", text: "text-yellow-800", bar: "bg-yellow-400" },
};
const OTHER: AreaStyle = { label: "가볍게·채우기", card: "bg-gray-100", text: "text-textSecondary", bar: "bg-gray-300" };

const getArea = (area: StudyArea | null) => (area ? AREAS[area] : OTHER);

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

const isResting = ({ status }: DayPlan) => status === "missed" || status === "off";

/** 앞으로 할 공부가 어느 분야에 얼마나 있는지 */
function PlannedTime({ plans }: { plans: DayPlan[] }) {
  const areas = getPlannedMinutes(plans);
  const total = areas.reduce((sum, { minutes }) => sum + minutes, 0);
  if (total === 0) return null;

  return (
    <div className="mt-5">
      <p className="text-base font-semibold text-text">
        남은 공부 <span className="text-primary">{formatMinutes(total)}</span>
      </p>
      <div aria-hidden="true" className="flex gap-0.5 h-3 mt-2 rounded-full overflow-hidden">
        {areas.map(({ area, minutes }) => (
          <span key={area ?? "other"} className={getArea(area).bar} style={{ width: `${(minutes / total) * 100}%` }} />
        ))}
      </div>
      <ul className="flex flex-wrap gap-x-4 gap-y-1 mt-2 list-none text-sm text-textSecondary">
        {areas.map(({ area, minutes }) => (
          <li key={area ?? "other"} className="flex items-center gap-1.5">
            <span className={cn("w-2.5 h-2.5 rounded-full", getArea(area).bar)} />
            {getArea(area).label} {formatMinutes(minutes)}
          </li>
        ))}
      </ul>
    </div>
  );
}

function TaskCard({ task }: { task: DayPlanTask }) {
  const { label, card, text } = getArea(task.area);
  const tag = task.area ? label : task.tag;
  return (
    <li className={cn("px-3.5 py-3 rounded-md", card)}>
      {tag && (
        <span className={cn("flex justify-between gap-2 mb-1 text-sm font-semibold whitespace-nowrap", text)}>
          {tag}
          {task.minutes !== null && <span className="tabular-nums">{task.minutes}분</span>}
        </span>
      )}
      <span className="block text-base font-semibold leading-snug text-text">{task.label}</span>
    </li>
  );
}

function DayCell({ plan, isToday }: { plan: DayPlan; isToday: boolean }) {
  const { dateKey, status, isLight, tasks, time } = plan;
  const isFilled = status === "done" || status === "madeUp";
  const isRest = isResting(plan);
  const Stamp = isRest ? RestStamp : SmileStamp;

  return (
    <li
      aria-current={isToday ? "date" : undefined}
      className={cn("flex lg:flex-col items-center lg:items-stretch gap-4 lg:gap-3 py-3 lg:py-0 lg:px-2 border-t lg:border-t-0 lg:border-l border-border first:border-t-0 lg:first:border-l-0", !isRest && "items-start")}
    >
      <div className="flex flex-col items-center shrink-0 w-10 lg:w-auto">
        <span className={cn("text-sm", isToday ? "font-bold text-brand-ink" : "text-textSecondary")}>{WEEKDAY_LABELS[getWeekday(dateKey)]}</span>
        <span
          aria-label={isToday ? `${parseDateKey(dateKey).day}일, 오늘` : undefined}
          className={cn(
            "flex items-center justify-center w-9 h-9 mt-0.5 rounded-full text-lg font-bold tabular-nums",
            isToday ? "bg-hero text-hero-ink" : isRest ? "text-gray-400" : "text-text",
          )}
        >
          {parseDateKey(dateKey).day}
        </span>
      </div>

      {(isRest || isFilled) && (
        <span
          className={cn(
            "order-last lg:order-none shrink-0 self-center rounded-full",
            isRest ? "w-9 h-9 bg-gray-100 text-gray-400" : "w-11 h-11 lg:w-14 lg:h-14 bg-hero text-hero-ink",
          )}
        >
          <Stamp />
        </span>
      )}

      <div className="flex flex-col flex-1 lg:flex-none min-w-0 gap-2">
        {time && (
          <p className="text-sm lg:text-center text-textSecondary">
            {time}
            {isLight && (
              <>
                <span className="lg:hidden">, </span>
                <span className="lg:block">10분만 해도 돼요</span>
              </>
            )}
          </p>
        )}
        {tasks.length > 0 && (
          <ul className="flex flex-col gap-2 list-none">
            {tasks.map((task, index) => (
              <TaskCard key={index} task={task} />
            ))}
          </ul>
        )}
        {tasks.length === 0 && <p className={cn("text-sm text-textSecondary lg:text-center", isRest && "lg:sr-only")}>{EMPTY_TEXT[status]}</p>}
      </div>
    </li>
  );
}

/** 한 주 동안 요일마다 무엇을 할지. 넓은 화면에서는 요일을 옆으로 늘어놓는다 */
export function WeekPlan({ plans, todayKey, onMove, onEdit }: WeekPlanProps) {
  const [monday, sunday] = [plans[0].dateKey, plans[6].dateKey];
  const thisMonday = getWeek(todayKey)[0];
  const title = monday === thisMonday ? "이번 주" : monday === addDaysToDateKey(thisMonday, 7) ? "다음 주" : monday === addDaysToDateKey(thisMonday, -7) ? "지난주" : null;
  const range = `${formatDay(monday)} ~ ${formatDay(sunday)}`;
  // 쉬어 간 날은 좁게 두고 남는 자리를 할 일이 있는 날에 준다
  const columns = plans.map((plan) => (isResting(plan) ? "minmax(56px, 0.4fr)" : "minmax(0, 1fr)")).join(" ");
  const arrowClass = "flex items-center justify-center w-11 h-11 rounded-full text-textSecondary hover:bg-gray-100";

  return (
    <section aria-label="주간 계획" className="p-5 sm:p-6 bg-surface rounded-lg shadow-card">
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

      <PlannedTime plans={plans} />

      <ol className="flex flex-col lg:grid mt-4 lg:mt-7 lg:-mx-2 lg:pb-2 list-none" style={{ gridTemplateColumns: columns }}>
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
