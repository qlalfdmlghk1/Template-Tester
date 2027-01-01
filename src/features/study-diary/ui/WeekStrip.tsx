import AppIcon from "@/shared/ui/atoms/AppIcon/AppIcon";
import { cn } from "@/shared/lib/cn";
import { addDaysToDateKey, getWeek, parseDateKey } from "@/shared/lib/date";
import { getHolidayName } from "@/shared/lib/holidays";
import type { ReactNode } from "react";
import type { DayAvailability } from "@/entities/study-day/model/study-day.type";
import type { WeekStatus } from "../model/routine";
import { SmileStamp } from "./Mascot";

const WEEKDAYS = ["월", "화", "수", "목", "금", "토", "일"];

interface WeekStripProps {
  selected: string;
  todayKey: string;
  studied: ReadonlySet<string>;
  /** 보고 있는 주의 상태 */
  status: WeekStatus;
  /** 이번 주에만 넘긴다 */
  message?: string;
  /** 공부했거나 금요일에 대신 채운 날 */
  filledDates: ReadonlySet<string>;
  getAvailability: (dateKey: string) => DayAvailability;
  /** 연차처럼 직접 휴일로 고른 날 */
  holidays: ReadonlySet<string>;
  onSelect: (dateKey: string) => void;
  /** 요일 아래에 보일 이번 주 진도 */
  children?: ReactNode;
}

/** 한 주를 가로로 늘어놓고 공부한 날을 채워 보여준다. 누르면 그날 다이어리로 간다 */
export function WeekStrip({ selected, todayKey, studied, status, message, filledDates, getAvailability, holidays, onSelect, children }: WeekStripProps) {
  const week = getWeek(selected);
  const [first, last] = [parseDateKey(week[0]), parseDateKey(week[6])];
  const arrowClass = "flex items-center justify-center w-11 h-11 rounded-full text-textSecondary hover:bg-gray-100";

  const days = week.map((dateKey, index) => {
    const availability = getAvailability(dateKey);
    const isHoliday = holidays.has(dateKey) || (index < 5 && getHolidayName(dateKey) !== null);
    const isStudied = studied.has(dateKey);
    const isMadeUp = !isStudied && filledDates.has(dateKey);
    const state = isStudied ? "학습 완료" : isMadeUp ? "금요일에 채움" : availability === "off" ? "쉬는 날" : availability === "light" ? "가벼운 날" : availability === "plans" ? "약속 있는 날" : isHoliday ? "휴일" : null;
    const caption = isMadeUp ? "채움" : availability === "light" ? "가볍게" : availability === "plans" ? "약속" : isHoliday ? "휴일" : null;
    return { dateKey, isStudied, isMadeUp, isOff: state === "쉬는 날", state, caption, isPast: dateKey < todayKey };
  });
  const hasCaption = days.some((day) => day.caption);

  return (
    <section aria-label="이번 주 학습 기록" className="p-5 bg-surface rounded-lg shadow-card">
      <div className="flex items-start justify-between gap-3">
        <h2 className="min-w-0 text-lg font-bold leading-snug tracking-tight text-text">
          {message ?? `${first.month}월 ${first.day}일 ~ ${last.month}월 ${last.day}일`}
        </h2>
        <div className="flex shrink-0 -mt-2 -mr-2">
          <button type="button" aria-label="지난주" className={arrowClass} onClick={() => onSelect(addDaysToDateKey(selected, -7))}>
            <AppIcon name="chevron-left" size={18} />
          </button>
          <button type="button" aria-label="다음 주" className={arrowClass} onClick={() => onSelect(addDaysToDateKey(selected, 7))}>
            <AppIcon name="chevron-right" size={18} />
          </button>
        </div>
      </div>
      <div className="flex items-center min-h-[44px] whitespace-nowrap">
        <p className="text-sm text-textSecondary tabular-nums">
          평일 <strong className="text-base text-primary">{status.filled}</strong>/{status.goal}일
          <span className="ml-3">
            {status.weekendGoal > 0 ? (
              <>
                주말 <strong className="text-base text-primary">{status.weekendFilled}</strong>/{status.weekendGoal}일
              </>
            ) : (
              "주말 쉼"
            )}
          </span>
        </p>
      </div>

      <div className="grid grid-cols-7 mt-2 -mx-2 sm:mx-0 sm:gap-1">
        {days.map(({ dateKey, isStudied, isMadeUp, isOff, state, caption, isPast }, index) => {
          const isToday = dateKey === todayKey;
          const { month, day } = parseDateKey(dateKey);

          return (
            <button
              key={dateKey}
              type="button"
              aria-pressed={dateKey === selected}
              aria-label={`${month}월 ${day}일${state ? `, ${state}` : ""}`}
              onClick={() => onSelect(dateKey)}
              className={cn("flex flex-col items-center gap-2 py-2.5 rounded-md", dateKey === selected ? "bg-brand-soft" : "hover:bg-gray-50")}
            >
              <span className={cn("text-sm", isToday ? "font-bold text-brand-ink" : "text-textSecondary")}>{isToday ? "오늘" : WEEKDAYS[index]}</span>
              <span
                className={cn(
                  "flex items-center justify-center w-9 h-9 min-[360px]:w-10 min-[360px]:h-10 sm:w-12 sm:h-12 rounded-full text-base font-semibold tabular-nums",
                  isStudied
                    ? "bg-hero text-hero-ink"
                    : isMadeUp
                      ? "bg-hero-soft text-hero-ink"
                      : isPast || isOff
                        ? "bg-gray-100 text-textSecondary"
                        : "border-2 border-gray-200 bg-surface text-text",
                )}
              >
                {isStudied || isMadeUp ? <SmileStamp /> : isOff ? "쉼" : day}
              </span>
              {hasCaption && <span className="h-4 text-xs text-textSecondary whitespace-nowrap">{caption}</span>}
            </button>
          );
        })}
      </div>
      {children}
    </section>
  );
}
