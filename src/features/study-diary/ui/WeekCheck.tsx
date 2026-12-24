import { useState } from "react";
import AppButton from "@/shared/ui/atoms/AppButton/AppButton";
import { cn } from "@/shared/lib/cn";
import { WEEKDAY_LABELS, getWeekday, parseDateKey } from "@/shared/lib/date";
import { createStudyDay } from "@/entities/study-day/model/study-day.type";
import type { DayAvailability } from "@/entities/study-day/model/study-day.type";
import { getWeekStatus } from "../model/routine";

const OPTIONS: { value: DayAvailability; label: string }[] = [
  { value: "ok", label: "가능" },
  { value: "late", label: "늦게" },
  { value: "off", label: "어려움" },
];

interface WeekCheckProps {
  title: string;
  /** 월요일부터 일요일까지 */
  week: string[];
  initial: Record<string, DayAvailability>;
  studied: ReadonlySet<string>;
  onSave: (next: Record<string, DayAvailability>) => void;
  onClose?: () => void;
}

/** 이번 주 약속 체크 — 평일 5일의 상태를 고르면 목표가 정해진다 */
export function WeekCheck({ title, week, initial, studied, onSave, onClose }: WeekCheckProps) {
  const [choices, setChoices] = useState(initial);
  const days = new Map(week.slice(0, 5).map((dateKey) => [dateKey, { ...createStudyDay(dateKey), availability: choices[dateKey] }]));
  const { goal } = getWeekStatus(week, days, studied, week[0]);

  return (
    <section aria-label="주간 약속 체크" className="p-5 bg-surface rounded-lg shadow-card">
      <h2 className="text-lg font-bold tracking-tight text-text">{title}</h2>
      <p className="mt-1 mb-3 text-sm text-textSecondary">공부하기 어려운 날만 바꿔 주세요. ‘늦게’는 30분 늦게 시작해요.</p>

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

      <div className="flex items-center justify-between gap-3 mt-4">
        <p className="text-base text-text">
          목표 <span className="font-bold text-primary">{goal}일</span>
        </p>
        <div className="flex gap-2">
          {onClose && (
            <AppButton variant="ghost" color="gray" onClick={onClose}>
              닫기
            </AppButton>
          )}
          <AppButton onClick={() => onSave(choices)}>저장</AppButton>
        </div>
      </div>
    </section>
  );
}
