import { useState } from "react";
import type { ReactNode } from "react";
import AppButton from "@/shared/ui/atoms/AppButton/AppButton";
import AppIcon from "@/shared/ui/atoms/AppIcon/AppIcon";
import { cn } from "@/shared/lib/cn";
import { WEEKDAY_LABELS, getWeekday } from "@/shared/lib/date";
import type { StudyStep } from "@/entities/study-day/model/study-day.type";
import { formatFrom, getStepGroup } from "../model/carry";
import type { CommuteQuestion } from "../model/commute";
import type { DayPlan, StudyArea } from "../model/routine";
import type { TodayEntry, TodayPlanState } from "../model/useTodayPlan";
import { getBoardDone, getBoardArea } from "../model/weekBoard";
import type { CompareDay } from "../model/weekCompare";
import { CommuteCard } from "./CommuteCard";
import { OpenLink } from "./StepList";
import { TaskCard } from "./TaskCard";
import { getArea } from "./planStyle";

interface WeekBoardProps {
  today: TodayPlanState;
  todayKey: string;
  /** 이번 주를 날마다 계획과 견준 것. 한 것을 여기서 찾는다 */
  days: CompareDay[];
  /** 내일부터 일요일까지 */
  ahead: DayPlan[];
  /** 이동할 때 볼 면접 질문 */
  commuteQuestions: ReadonlyMap<string, CommuteQuestion[]>;
  solvedUrls?: ReadonlySet<string>;
  /** 이번 주 진도 */
  progress: ReactNode;
}

const getDayName = (dateKey: string, todayKey: string) => (dateKey === todayKey ? "오늘" : `${WEEKDAY_LABELS[getWeekday(dateKey)]}요일`);

function Column({ title, count, className, children }: { title: string; count: number; className?: string; children: ReactNode }) {
  return (
    <section aria-label={title} className={cn("min-w-0 p-3 rounded-lg bg-background", className)}>
      <h3 className="flex items-center gap-2 px-1 pb-3 text-base font-bold text-text">
        {title}
        <span className="text-sm font-semibold tabular-nums text-textSecondary">{count}</span>
      </h3>
      <div className="flex flex-col gap-2">{children}</div>
    </section>
  );
}

const emptyText = "px-1 py-3 text-sm break-keep text-textSecondary";

function AreaLabel({ area }: { area: StudyArea | null }) {
  const { label, text, icon } = getArea(area);
  return (
    <span className={cn("flex items-center gap-1.5 text-sm font-semibold whitespace-nowrap", text)}>
      <AppIcon name={icon} size={16} />
      {label}
    </span>
  );
}

interface StepCardProps {
  entry: TodayEntry;
  todayKey: string;
  isDoing: boolean;
  onDoing: (step: StudyStep | null) => void;
}

/** 오늘 할 것 하나. 진행 중이면 하는 방법까지 펼친다 */
function StepCard({ entry: { step, onToggle, onDrop }, todayKey, isDoing, onDoing }: StepCardProps) {
  const isLate = getStepGroup(step, todayKey) === "late";
  const isEarly = getStepGroup(step, todayKey) === "early";
  return (
    <article aria-label={step.label} className={cn("p-3.5 rounded-md bg-surface border", isDoing ? "border-2 border-primary" : isLate ? "border-error" : "border-border")}>
      <div className="flex items-center justify-between gap-2 mb-1">
        <AreaLabel area={getBoardArea(step)} />
        <span className="text-sm tabular-nums text-textSecondary">{step.minutes}분</span>
      </div>
      <p className="text-base font-semibold leading-snug break-keep text-text">{step.label}</p>
      {step.from && step.from !== todayKey && (
        <p className={cn("mt-1 text-sm", isLate ? "font-semibold text-error" : "text-textSecondary")}>
          {formatFrom(step.from, todayKey)} 계획{isEarly && ", 안 해도 괜찮아요"}
        </p>
      )}
      {isDoing && step.guide && (
        <ol className={cn("mt-2 text-sm leading-relaxed text-textSecondary", step.guide.length > 1 && "pl-4 list-decimal")}>
          {step.guide.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ol>
      )}
      <div className="flex items-center gap-3 mt-3">
        {isDoing ? (
          <AppButton size="sm" onClick={onToggle}>
            완료
          </AppButton>
        ) : (
          <AppButton size="sm" variant="outline" onClick={() => onDoing(step)}>
            진행 중으로
          </AppButton>
        )}
        {step.path && <OpenLink path={step.path} label="열기" className="py-2 text-sm font-semibold text-text" onClick={() => !isDoing && onDoing(step)} />}
        {isDoing && (
          <button type="button" className="py-2 ml-auto text-sm text-textSecondary" onClick={() => onDoing(null)}>
            할 일로
          </button>
        )}
        {!isDoing && onDrop && (
          <button type="button" aria-label={`${step.label} 빼기`} className="py-2 ml-auto text-sm text-textSecondary" onClick={onDrop}>
            빼기
          </button>
        )}
      </div>
    </article>
  );
}

/** 이번 주를 할 일, 진행 중, 완료로 나눠 본다. 기록이 남는 학습은 끝내면 저절로 완료로 간다. 날짜는 옮길 수 없다 */
export function WeekBoard({ today, todayKey, days, ahead, commuteQuestions, solvedUrls, progress }: WeekBoardProps) {
  const [showsAhead, setShowsAhead] = useState(false);
  const { entries, isDoing, setDoing, hiddenCount, setShowsAllCarried, isResting } = today;
  const left = entries.filter(({ step }) => !step.isDone);
  const doing = left.filter(({ step }) => isDoing(step)).slice(0, 1);
  const todo = left.filter((entry) => !doing.includes(entry));
  const commute = commuteQuestions.get(todayKey);
  const isCommuteLeft = commute?.some((item) => !item.isDone) ?? false;
  const done = getBoardDone({ entries, days, todayKey, commuteQuestions });
  const doneCount = done.reduce((sum, { items }) => sum + items.length, 0);
  const upcoming = ahead.filter(({ dateKey, tasks }) => tasks.length > 0 || commuteQuestions.has(dateKey));
  const upcomingCount = upcoming.reduce((sum, { dateKey, tasks }) => sum + tasks.length + (commuteQuestions.has(dateKey) ? 1 : 0), 0);

  return (
    <section aria-label="이번 주 보드" className="p-4 sm:p-6 bg-surface rounded-lg shadow-card">
      {progress}
      <div className="grid md:grid-cols-3 items-start gap-3 mt-5">
        <Column title="할 일" count={todo.length + (isCommuteLeft ? 1 : 0) + hiddenCount} className="order-2 md:order-1">
          {todo.map((entry, index) => (
            <StepCard key={`${entry.step.from}-${entry.step.label}-${index}`} entry={entry} todayKey={todayKey} isDoing={false} onDoing={setDoing} />
          ))}
          {hiddenCount > 0 && (
            <AppButton size="sm" variant="ghost" color="gray" onClick={() => setShowsAllCarried(true)}>
              밀린 학습 {hiddenCount}개 더 보기
            </AppButton>
          )}
          {commute && isCommuteLeft && <CommuteCard items={commute} isToday />}
          {todo.length === 0 && !isCommuteLeft && hiddenCount === 0 && <p className={emptyText}>{isResting ? "오늘은 쉬는 날이에요." : doing.length > 0 ? "진행 중인 것만 끝내면 돼요." : "오늘 할 것을 다 했어요!"}</p>}
          {upcomingCount > 0 && (
            <>
              <AppButton size="sm" variant="ghost" color="gray" aria-expanded={showsAhead} onClick={() => setShowsAhead((prev) => !prev)}>
                {showsAhead ? "이번 주 나머지 접기" : `이번 주 나머지 ${upcomingCount}개 보기`}
              </AppButton>
              {showsAhead &&
                upcoming.map(({ dateKey, tasks }) => (
                  <div key={dateKey}>
                    <p className="px-1 pt-2 pb-1.5 text-sm font-semibold text-textSecondary">{getDayName(dateKey, todayKey)}</p>
                    <ul className="flex flex-col gap-2 list-none">
                      {tasks.map((task, index) => (
                        <TaskCard key={index} task={task} solvedUrls={solvedUrls} />
                      ))}
                      {commuteQuestions.has(dateKey) && (
                        <li>
                          <CommuteCard items={commuteQuestions.get(dateKey)!} />
                        </li>
                      )}
                    </ul>
                  </div>
                ))}
            </>
          )}
        </Column>

        <Column title="진행 중" count={doing.length} className="order-1 md:order-2">
          {doing.map((entry) => (
            <StepCard key={entry.step.label} entry={entry} todayKey={todayKey} isDoing onDoing={setDoing} />
          ))}
          {doing.length === 0 && <p className={emptyText}>지금 할 것 하나를 진행 중으로 바꿔요.</p>}
        </Column>

        <Column title="완료" count={doneCount} className="order-3">
          {done.map(({ dateKey, items }) => (
            <div key={dateKey}>
              <p className="px-1 pb-1.5 text-sm font-semibold text-textSecondary">{getDayName(dateKey, todayKey)}</p>
              <ul className="flex flex-col gap-1.5 list-none">
                {items.map(({ label, area, note, onUndo }, index) => (
                  <li key={index} className="flex items-center gap-2 min-h-[44px] px-3 py-2 rounded-md bg-surface border border-border">
                    <AppIcon name="check" size={16} className={cn("shrink-0", getArea(area).text)} />
                    <span className="flex-1 min-w-0 text-base leading-snug break-keep text-text">
                      {label}
                      {note && <span className="block text-sm text-textSecondary">{note}</span>}
                    </span>
                    {onUndo && (
                      <button type="button" aria-label={`${label} 되돌리기`} className="shrink-0 py-1.5 text-sm text-textSecondary" onClick={onUndo}>
                        되돌리기
                      </button>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          ))}
          {doneCount === 0 && <p className={emptyText}>끝내면 여기에 모여요.</p>}
        </Column>
      </div>
    </section>
  );
}
