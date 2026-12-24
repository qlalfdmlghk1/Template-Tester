import { useState } from "react";
import AppButton from "@/shared/ui/atoms/AppButton/AppButton";
import { cn } from "@/shared/lib/cn";
import { WEEKDAY_LABELS, getWeekday, parseDateKey } from "@/shared/lib/date";
import { TASK_KINDS, createStudyDay } from "@/entities/study-day/model/study-day.type";
import type { DayAvailability, TaskKind } from "@/entities/study-day/model/study-day.type";
import { getWeekStatus } from "../model/routine";

const OPTIONS: { value: DayAvailability; label: string }[] = [
  { value: "ok", label: "가능" },
  { value: "late", label: "늦게" },
  { value: "off", label: "어려움" },
];

const TASK_LABELS: Record<TaskKind, string> = {
  retry: "틀린 코테 다시 풀기",
  cs: "CS 오답 풀기",
  explain: "1분 동안 설명하기",
  new: "새 코테 풀기",
};

/** 평일이 5일이라 그보다 많이 고르지 않는다 */
const MAX_TASKS = 5;

interface WeekCheckProps {
  title: string;
  /** 월요일부터 일요일까지 */
  week: string[];
  initial: Record<string, DayAvailability>;
  initialPlan: TaskKind[];
  studied: ReadonlySet<string>;
  onSave: (next: Record<string, DayAvailability>, plan: TaskKind[]) => void;
  onClose?: () => void;
}

/** 한 주 정하기 — 약속이 있는 날과 할 공부를 고른다. 약속에 맞춰 목표가 정해진다 */
export function WeekCheck({ title, week, initial, initialPlan, studied, onSave, onClose }: WeekCheckProps) {
  const [choices, setChoices] = useState(initial);
  const [taskCounts, setTaskCounts] = useState(
    () => Object.fromEntries(TASK_KINDS.map((kind) => [kind, initialPlan.filter((item) => item === kind).length])) as Record<TaskKind, number>,
  );
  const total = TASK_KINDS.reduce((sum, kind) => sum + taskCounts[kind], 0);
  // 한 종류씩 번갈아 나오게 늘어놓는다
  const plan = Array.from({ length: MAX_TASKS }, (_, round) => TASK_KINDS.filter((kind) => taskCounts[kind] > round)).flat();
  const changeCount = (kind: TaskKind, amount: number) => setTaskCounts((prev) => ({ ...prev, [kind]: prev[kind] + amount }));
  const stepButton = "flex items-center justify-center w-11 h-11 rounded-md text-xl text-text hover:bg-gray-100 disabled:text-gray-300 disabled:hover:bg-transparent";

  const days = new Map(week.slice(0, 5).map((dateKey) => [dateKey, { ...createStudyDay(dateKey), availability: choices[dateKey] }]));
  const { goal } = getWeekStatus(week, days, studied, week[0]);

  return (
    <section aria-label="한 주 정하기" className="p-5 bg-surface rounded-lg shadow-card">
      <h2 className="text-lg font-bold tracking-tight text-text">{title}</h2>
      <p className="mt-1 text-sm text-textSecondary">바꿀 게 없으면 그대로 저장하면 돼요.</p>

      <h3 className="mt-5 text-base font-bold text-text">약속이 있는 날</h3>
      <p className="mt-0.5 mb-1 text-sm text-textSecondary">‘늦게’는 30분 늦게 시작해요.</p>

      <div className="flex flex-col divide-y divide-border">
        {week.slice(0, 5).map((dateKey) => {
          const label = `${WEEKDAY_LABELS[getWeekday(dateKey)]}요일`;
          return (
            <div key={dateKey} role="group" aria-label={label} className="flex items-center justify-between gap-3 py-2">
              <span className="text-base font-semibold text-text whitespace-nowrap">
                {WEEKDAY_LABELS[getWeekday(dateKey)]} <span className="text-sm font-normal text-textSecondary">{parseDateKey(dateKey).day}일</span>
              </span>
              <div className="flex p-1 rounded-md bg-gray-100">
                {OPTIONS.map((option) => (
                  <button
                    key={option.value}
                    type="button"
                    aria-pressed={choices[dateKey] === option.value}
                    onClick={() => setChoices((prev) => ({ ...prev, [dateKey]: option.value }))}
                    className={cn(
                      "min-w-[60px] min-h-[40px] px-2 text-sm font-semibold rounded-sm",
                      choices[dateKey] === option.value ? "bg-surface text-primary shadow-card" : "text-textSecondary",
                    )}
                  >
                    {option.label}
                  </button>
                ))}
              </div>
            </div>
          );
        })}
      </div>

      <h3 className="mt-6 text-base font-bold text-text">평일에 할 공부</h3>
      <p className="mt-0.5 mb-1 text-sm text-textSecondary">하루에 하나씩 나와요. 더 하고 싶은 걸 늘려 보세요.</p>
      <div className="flex flex-col divide-y divide-border">
        {TASK_KINDS.map((kind) => (
          <div key={kind} role="group" aria-label={TASK_LABELS[kind]} className="flex items-center justify-between gap-3 py-1.5">
            <span className={cn("text-base", taskCounts[kind] > 0 ? "font-semibold text-text" : "text-textSecondary")}>{TASK_LABELS[kind]}</span>
            <div className="flex items-center shrink-0">
              <button
                type="button"
                aria-label="줄이기"
                disabled={taskCounts[kind] === 0 || total === 1}
                onClick={() => changeCount(kind, -1)}
                className={stepButton}
              >
                −
              </button>
              <span aria-live="polite" className="w-10 text-center text-base font-bold text-text tabular-nums">
                {taskCounts[kind]}번
              </span>
              <button type="button" aria-label="늘리기" disabled={total >= MAX_TASKS} onClick={() => changeCount(kind, 1)} className={stepButton}>
                +
              </button>
            </div>
          </div>
        ))}
      </div>

      <div className="flex items-center justify-between gap-3 mt-5">
        <p className="text-base text-text">
          평일 목표 <span className="font-bold text-primary">{goal}일</span>
        </p>
        <div className="flex gap-2">
          {onClose && (
            <AppButton variant="ghost" color="gray" onClick={onClose}>
              닫기
            </AppButton>
          )}
          <AppButton onClick={() => onSave(choices, plan)}>저장</AppButton>
        </div>
      </div>
    </section>
  );
}
