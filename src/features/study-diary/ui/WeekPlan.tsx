import type { ReactNode } from "react";
import AppButton from "@/shared/ui/atoms/AppButton/AppButton";
import AppIcon from "@/shared/ui/atoms/AppIcon/AppIcon";
import { cn } from "@/shared/lib/cn";
import { WEEKDAY_LABELS, addDaysToDateKey, getWeek, getWeekday, parseDateKey } from "@/shared/lib/date";
import { getHolidayName } from "@/shared/lib/holidays";
import type { DayPlan } from "../model/routine";
import type { CommuteQuestion } from "../model/commute";
import { CommuteCard } from "./CommuteCard";
import { EMPTY_TEXT } from "./planStyle";
import { WeekStack } from "./WeekStack";
import { TaskCard } from "./TaskCard";
import { RestStamp, SmileStamp } from "./Mascot";

interface WeekPlanProps {
  /** 월요일부터 일요일까지 */
  plans: DayPlan[];
  todayKey: string;
  /** 코드트리에서 혼자 풀어 제출한 문제. 아직 모르면 넘기지 않는다 */
  solvedUrls?: ReadonlySet<string>;
  /** 이동할 때 볼 면접 질문 */
  commuteQuestions: ReadonlyMap<string, CommuteQuestion[]>;
  /** 오늘 볼 질문이 남았는지 */
  isReviewLeft: boolean;
  /** 코드트리를 얼마나 풀었는지 */
  codingProgress: ReactNode;
  /** 이번 주에만 넘긴다 */
  weekProgress?: ReactNode;
  /** 앞뒤 주로 옮긴다 (-1, 1) */
  onMove: (amount: number) => void;
  /** 지난 주는 바꿀 수 없어 넘기지 않는다 */
  onEdit?: () => void;
}

const formatDay = (dateKey: string) => {
  const { month, day } = parseDateKey(dateKey);
  return `${month}월 ${day}일`;
};

const isResting = ({ status }: DayPlan) => status === "missed" || status === "off";

function DayCell({ plan, commute, isToday, isReviewLeft, solvedUrls }: { plan: DayPlan; commute?: CommuteQuestion[]; isToday: boolean; isReviewLeft: boolean; solvedUrls?: ReadonlySet<string> }) {
  const { dateKey, status, tasks, time } = plan;
  // 오늘 볼 면접 질문이 남았으면 아직 다 한 날이 아니다
  const isLeft = isToday && isReviewLeft;
  const isFilled = (status === "done" || status === "madeUp") && !isLeft;
  const isRest = isResting(plan);
  const holiday = getHolidayName(dateKey) ?? (plan.isHoliday ? "휴일" : null);
  const Stamp = isRest ? RestStamp : SmileStamp;

  return (
    <li
      aria-current={isToday ? "date" : undefined}
      className={cn("flex lg:flex-col items-center lg:items-stretch gap-4 lg:gap-3 py-3 lg:py-0 lg:px-2 border-t lg:border-t-0 lg:border-l border-border first:border-t-0 lg:first:border-l-0", !isRest && "items-start")}
    >
      {/* 넓은 화면에서는 바로 위 블록 그림에 날짜와 얼굴이 있다 */}
      <div className="flex flex-col items-center shrink-0 w-10 lg:sr-only">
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
            "order-last shrink-0 self-center rounded-full lg:hidden",
            isRest ? "w-9 h-9 bg-gray-100 text-gray-400" : "w-11 h-11 bg-hero text-hero-ink",
          )}
        >
          <Stamp />
        </span>
      )}

      <div className="flex flex-col flex-1 lg:flex-none min-w-0 gap-2">
        {(holiday || time) && (
          <p className="text-sm lg:text-center text-textSecondary">
            {holiday && <span className="font-semibold text-primary">{holiday}{time && ", "}</span>}
            {/* 이름과 시간이 한 줄에 들어가게 시작만 적는다 */}
            {holiday ? time?.replace(/~.*/, "부터") : time}
          </p>
        )}
        {commute && <CommuteCard items={commute} isToday={isLeft} />}
        {tasks.length > 0 && (
          <ul className="flex flex-col gap-2 list-none">
            {tasks.map((task, index) => (
              <TaskCard key={index} task={task} isDone={status === "done"} solvedUrls={solvedUrls} />
            ))}
          </ul>
        )}
        {tasks.length === 0 && <p className={cn("text-sm text-textSecondary lg:text-center", isRest && "lg:sr-only")}>{EMPTY_TEXT[status]}</p>}
      </div>
    </li>
  );
}

/** 한 주 동안 요일마다 무엇을 할지. 넓은 화면에서는 요일을 옆으로 늘어놓는다 */
export function WeekPlan({ plans, todayKey, solvedUrls, commuteQuestions, isReviewLeft, codingProgress, weekProgress, onMove, onEdit }: WeekPlanProps) {
  const [monday, sunday] = [plans[0].dateKey, plans[6].dateKey];
  const thisMonday = getWeek(todayKey)[0];
  const title = monday === thisMonday ? "이번 주" : monday === addDaysToDateKey(thisMonday, 7) ? "다음 주" : monday === addDaysToDateKey(thisMonday, -7) ? "지난주" : null;
  const range = `${formatDay(monday)} ~ ${formatDay(sunday)}`;
  // 쉬어 간 날은 좁게 두고 남는 자리를 할 일이 있는 날에 준다
  const columns = plans.map((plan) => (isResting(plan) && !commuteQuestions.has(plan.dateKey) ? "minmax(56px, 0.4fr)" : "minmax(0, 1fr)")).join(" ");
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

      {weekProgress}
      <WeekStack key={monday} plans={plans} todayKey={todayKey} commuteQuestions={commuteQuestions} isReviewLeft={isReviewLeft} columns={columns} />

      <ol className="flex flex-col lg:grid mt-2 lg:mt-5 lg:-mx-2 lg:pb-2 list-none" style={{ gridTemplateColumns: columns }}>
        {plans.map((plan) => (
          <DayCell key={plan.dateKey} plan={plan} commute={commuteQuestions.get(plan.dateKey)} isToday={plan.dateKey === todayKey} isReviewLeft={isReviewLeft} solvedUrls={solvedUrls} />
        ))}
      </ol>

      {codingProgress}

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
