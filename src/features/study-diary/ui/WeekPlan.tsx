import type { ReactNode } from "react";
import { cn } from "@/shared/lib/cn";
import { WEEKDAY_LABELS, getWeekday, parseDateKey } from "@/shared/lib/date";
import { getHolidayName } from "@/shared/lib/holidays";
import { formatMinutes, getPlannedMinutes } from "../model/routine";
import type { DayPlan } from "../model/routine";
import type { CommuteQuestion } from "../model/commute";
import { CommuteCard } from "./CommuteCard";
import { EMPTY_TEXT, getArea } from "./planStyle";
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
}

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
        {tasks.length === 0 && <p className={cn("text-sm text-textSecondary break-keep lg:text-center")}>{EMPTY_TEXT[status]}</p>}
      </div>
    </li>
  );
}

/** 한 주 동안 요일마다 무엇을 할지. 넓은 화면에서는 요일을 옆으로 늘어놓는다 */
export function WeekPlan({ plans, todayKey, solvedUrls, commuteQuestions, isReviewLeft, codingProgress, weekProgress }: WeekPlanProps) {
  const planned = plans[6].dateKey >= todayKey ? getPlannedMinutes(plans) : [];
  // 쉬어 간 날은 좁게 두고 남는 자리를 할 일이 있는 날에 준다
  const columns = plans.map((plan) => (isResting(plan) && !commuteQuestions.has(plan.dateKey) ? "minmax(56px, 0.4fr)" : "minmax(0, 1fr)")).join(" ");

  return (
    <section aria-label="주간 계획" className="p-5 sm:p-6 bg-surface rounded-lg shadow-card">
      <h2 className="text-lg font-bold tracking-tight text-text">날마다 할 일</h2>
      {weekProgress}
      {planned.length > 0 && (
        <ul aria-label="남은 학습 시간" className="flex flex-wrap items-center gap-x-4 gap-y-1 mt-3 text-sm list-none text-textSecondary">
          <li className="text-base font-bold text-text">남은 학습 {formatMinutes(planned.reduce((sum, { minutes }) => sum + minutes, 0))}</li>
          {planned.map(({ area, minutes }) => (
            <li key={area ?? "other"} className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full" style={{ background: getArea(area).dot }} />
              {getArea(area).label} {formatMinutes(minutes)}
            </li>
          ))}
        </ul>
      )}

      <ol className="flex flex-col lg:grid mt-2 lg:mt-6 lg:-mx-2 lg:pb-2 list-none" style={{ gridTemplateColumns: columns }}>
        {plans.map((plan) => (
          <DayCell key={plan.dateKey} plan={plan} commute={commuteQuestions.get(plan.dateKey)} isToday={plan.dateKey === todayKey} isReviewLeft={isReviewLeft} solvedUrls={solvedUrls} />
        ))}
      </ol>

      {codingProgress}
    </section>
  );
}
