import { addDaysToDateKey, getStudyDateKey } from "@/shared/lib/date";
import type { ExamRecord } from "@/entities/exam-note/model/exam-note.type";
import type { SolveLog } from "@/entities/solve-log/model/solve-log.type";
import type { StudyDay } from "@/entities/study-day/model/study-day.type";
import { isSessionDone } from "./routine";

/** 풀이 기록이 속한 공부 날짜. 직접 넣은 기록은 시각이 없어 적힌 날짜를 그대로 쓴다 */
export function getSolveStudyDate(log: Pick<SolveLog, "source" | "dateKey" | "solvedAt">): string {
  return log.source === "manual" ? log.dateKey : getStudyDateKey(log.solvedAt);
}

/** 공부한 흔적이 있는 날 — 마친 공부, 코테 풀이, 시험, CS 복습, 끝낸 할 일 중 하나라도 있으면 */
export function getStudiedDates(solveDates: Iterable<string>, records: ExamRecord[], days: StudyDay[], now: number): Set<string> {
  const dates = new Set(solveDates);
  records.forEach((record) => dates.add(getStudyDateKey(new Date(record.takenAt))));
  days.forEach((day) => {
    if (day.csReviewed > 0 || day.todos.some((todo) => todo.done) || day.sessions.some((session) => isSessionDone(session, now))) {
      dates.add(day.dateKey);
    }
  });
  return dates;
}

export interface ExamProgress {
  title: string;
  correct: number;
  total: number;
  /** 같은 시험을 전에 봤을 때보다 더 맞힌 문제 수. 처음이거나 문항 수가 달라졌으면 null */
  change: number | null;
}

/** 시험마다 가장 최근 점수와 지난번 대비 변화 */
export function getExamProgress(records: ExamRecord[]): ExamProgress[] {
  const byTitle = new Map<string, ExamRecord[]>();
  [...records]
    .sort((a, b) => b.takenAt - a.takenAt)
    .forEach((record) => byTitle.set(record.title, [...(byTitle.get(record.title) ?? []), record]));

  return [...byTitle.values()].map(([latest, previous]) => ({
    title: latest.title,
    correct: latest.correct,
    total: latest.total,
    change: previous && previous.total === latest.total ? latest.correct - previous.correct : null,
  }));
}

/** 이번 달과 지난달에 푼 코테 문제 수 */
export function getMonthlySolves(dateKeys: string[], todayKey: string): { current: number; previous: number } {
  const month = todayKey.slice(0, 7);
  const previousMonth = addDaysToDateKey(`${month}-01`, -1).slice(0, 7);
  const count = (key: string) => dateKeys.filter((dateKey) => dateKey.startsWith(key)).length;
  return { current: count(month), previous: count(previousMonth) };
}
