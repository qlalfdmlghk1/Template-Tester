import { useState } from "react";
import AppButton from "@/shared/ui/atoms/AppButton/AppButton";
import { ActionBar } from "@/shared/ui/molecules/ActionBar";
import AppModal from "@/shared/ui/molecules/AppModal/AppModal";
import { cn } from "@/shared/lib/cn";
import { WEEKDAY_LABELS, getWeekday, parseDateKey } from "@/shared/lib/date";
import { getHolidayName } from "@/shared/lib/holidays";
import { TASK_KINDS } from "@/entities/study-day/model/study-day.type";
import type { TaskKind } from "@/entities/study-day/model/study-day.type";
import { DEFAULT_HOME_AT, TASK_LABELS, arrangePlan, getMinutesAfterHome, isDayOff, isFreeDay } from "../model/routine";
import { DayChoicePicker } from "./DayChoicePicker";
import type { DayChoice } from "./DayChoicePicker";

/** 평일이 5일이라 그보다 많이 고르지 않는다 */
const MAX_TASKS = 5;

interface WeekCheckProps {
  title: string;
  /** 월요일부터 일요일까지 */
  week: string[];
  initial: Record<string, DayChoice>;
  initialPlan: TaskKind[];
  /** 이 날까지는 바꿀 수 없다 */
  lockedUntil: string | null;
  onSave: (next: Record<string, DayChoice>, plan: TaskKind[]) => void;
  /** 저장하지 않고 닫는 버튼 글자 */
  closeLabel: string;
  onClose: () => void;
}

/** 한 주 정하기 — 약속이 있는 날과 할 공부를 고른다. 쉬는 날을 빼고 목표가 정해진다 */
export function WeekCheck({ title, week, initial, initialPlan, lockedUntil, closeLabel, onSave, onClose }: WeekCheckProps) {
  const [choices, setChoices] = useState(initial);
  const [taskCounts, setTaskCounts] = useState(
    () => Object.fromEntries(TASK_KINDS.map((kind) => [kind, initialPlan.filter((item) => item === kind).length])) as Record<TaskKind, number>,
  );
  const total = TASK_KINDS.reduce((sum, kind) => sum + taskCounts[kind], 0);
  const plan = arrangePlan(taskCounts);
  const changeCount = (kind: TaskKind, amount: number) => setTaskCounts((prev) => ({ ...prev, [kind]: prev[kind] + amount }));
  /** 스터디가 있어 가볍게 하던 수요일도 휴일이면 보통으로, 휴일을 풀면 다시 가볍게 */
  const toggleHoliday = (dateKey: string) =>
    setChoices((prev) => {
      const choice = prev[dateKey];
      const isHoliday = !choice.isHoliday;
      const isDefault = getWeekday(dateKey) === 3 && choice.availability === (isHoliday ? "light" : "ok");
      return { ...prev, [dateKey]: { ...choice, isHoliday, ...(isDefault && { availability: isHoliday ? "ok" : "light" }) } };
    });
  const stepButton = "flex items-center justify-center w-11 h-11 rounded-md text-xl text-text hover:bg-gray-100 disabled:text-gray-300 disabled:hover:bg-transparent";

  const goal = week.filter((dateKey) => {
    const { availability, homeAt } = choices[dateKey];
    return availability === "plans" ? getMinutesAfterHome(homeAt ?? DEFAULT_HOME_AT) >= 10 : availability !== "off";
  }).length;

  return (
    <AppModal
      title={title}
      description="바꿀 게 없으면 그대로 저장해요. 연차 쓰는 날은 날짜 옆 휴일을 눌러요."
      size="lg"
      // 고르던 것이 실수로 사라지지 않게 바깥을 눌러도 닫지 않는다
      closeOnOverlay={false}
      onClose={onClose}
      bodyClassName="gap-0"
      footer={
        <div className="flex flex-col gap-3">
          <p className="text-base text-center text-text">
            공부할 날 <span className="font-bold text-primary">{goal}일</span>
          </p>
          <ActionBar>
            <AppButton size="lg" variant="outline" color="gray" onClick={onClose}>
              {closeLabel}
            </AppButton>
            <AppButton size="lg" onClick={() => onSave(choices, plan)}>
              저장
            </AppButton>
          </ActionBar>
        </div>
      }
    >
      <div className="divide-y divide-border">
        {[week.slice(0, 5), week.slice(5)].map((group) => (
          <div key={group[0]} className="flex flex-col gap-2 py-3">
            {group.map((dateKey) => {
              const weekday = WEEKDAY_LABELS[getWeekday(dateKey)];
              const holiday = getHolidayName(dateKey);
              const isFree = isFreeDay(dateKey, choices[dateKey]);
              const isLocked = lockedUntil !== null && dateKey <= lockedUntil;
              return (
                <div key={dateKey} role="group" aria-label={`${weekday}요일${holiday ? `, ${holiday}` : ""}`} className="flex flex-wrap items-center gap-x-3 gap-y-2">
                  <div className="flex items-center flex-1 gap-3">
                    <p className={cn("text-base font-semibold whitespace-nowrap", isFree ? "text-primary" : "text-text")}>
                      {weekday} <span className="text-sm font-normal tabular-nums text-textSecondary">{parseDateKey(dateKey).day}일</span>
                      {holiday && <span className="block text-sm font-normal">{holiday}</span>}
                    </p>
                    {!isDayOff(dateKey) && (
                      <button
                        type="button"
                        disabled={isLocked}
                        aria-pressed={choices[dateKey].isHoliday}
                        onClick={() => toggleHoliday(dateKey)}
                        className={cn(
                          "min-h-[40px] px-3 text-sm rounded-md border disabled:opacity-50 whitespace-nowrap",
                          choices[dateKey].isHoliday ? "border-primary bg-brand-soft font-semibold text-brand-ink" : "border-border text-textSecondary hover:bg-gray-50",
                        )}
                      >
                        휴일
                      </button>
                    )}
                  </div>
                  <DayChoicePicker
                    isFree={isFree}
                    value={choices[dateKey]}
                    disabled={isLocked}
                    onChange={(value) => setChoices((prev) => ({ ...prev, [dateKey]: value }))}
                  />
                </div>
              );
            })}
          </div>
        ))}
      </div>

      <h3 className="mt-3 text-base font-bold text-text">평일 학습</h3>
      <p className="mt-0.5 mb-1 text-sm text-textSecondary">하루에 하나씩 나와요. 못 한 날이 있으면 금요일에 하나 채워요.</p>
      <div className="flex flex-col">
        {TASK_KINDS.map((kind) => (
          <div key={kind} role="group" aria-label={TASK_LABELS[kind]} className="flex items-center justify-between gap-3">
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
    </AppModal>
  );
}
