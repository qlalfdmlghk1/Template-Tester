import { addDaysToDateKey, getStudyDateKey, getWeek, parseDateKey } from "@/shared/lib/date";
import type { ExamRecord } from "@/entities/exam-note/model/exam-note.type";
import type { StudyDay } from "@/entities/study-day/model/study-day.type";
import { getWeekStatus, isSessionDone } from "./routine";

/** 날짜마다 한 공부의 개수 — 푼 코테, 본 시험, 마친 루틴, 끝낸 할 일을 하나씩, CS 복습은 하루에 하나로 센다 */
export function getDailyCounts(solveDates: string[], records: ExamRecord[], days: StudyDay[], now: number): Map<string, number> {
  const counts = new Map<string, number>();
  const add = (dateKey: string, amount = 1) => {
    if (amount > 0) counts.set(dateKey, (counts.get(dateKey) ?? 0) + amount);
  };

  solveDates.forEach((dateKey) => add(dateKey));
  records.forEach((record) => add(getStudyDateKey(new Date(record.takenAt))));
  days.forEach((day) => {
    add(day.dateKey, day.sessions.filter((session) => isSessionDone(session, now)).length);
    add(day.dateKey, day.todos.filter((todo) => todo.done).length);
    add(day.dateKey, Number(day.csReviewed > 0));
  });
  return counts;
}

/** 잔디 한 칸의 진하기 0~4 */
export function getLevel(count: number): number {
  return Math.min(4, count);
}

/** 오늘이 든 주까지 53주의 첫날(월요일) */
export function getYearStart(todayKey: string): string {
  return addDaysToDateKey(getWeek(todayKey)[0], -52 * 7);
}

export interface WeeklyResult {
  /** 그 주 월요일 "12/21" */
  label: string;
  filled: number;
  goal: number;
  isReached: boolean;
}

/** 최근 몇 주 동안 평일에 채운 날. 기록을 시작하기 전 주는 뺀다 */
export function getWeeklyResults(days: ReadonlyMap<string, StudyDay>, filledDates: ReadonlySet<string>, todayKey: string, weeks = 8): WeeklyResult[] {
  const thisMonday = getWeek(todayKey)[0];
  const first = [...filledDates].sort()[0] ?? todayKey;

  return Array.from({ length: weeks }, (_, index) => getWeek(addDaysToDateKey(thisMonday, (index - weeks + 1) * 7)))
    .filter((week) => week[6] >= first)
    .map((week) => {
      const { filled, goal } = getWeekStatus(week, days, filledDates, todayKey);
      const { month, day } = parseDateKey(week[0]);
      return { label: `${month}/${day}`, filled, goal, isReached: goal > 0 && filled >= goal };
    });
}
