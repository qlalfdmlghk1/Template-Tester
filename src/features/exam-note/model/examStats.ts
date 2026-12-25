import { addDaysToDateKey, getWeek, parseDateKey, toKstDateKey } from "@/shared/lib/date";
import type { ExamRecord } from "@/entities/exam-note/model/exam-note.type";
import type { StudyDay } from "@/entities/study-day/model/study-day.type";

export interface ExamTrendItem {
  title: string;
  /** 오래된 응시부터 */
  attempts: { label: string; correct: number; total: number; rate: number }[];
}

/** 두 번 이상 본 시험의 점수 변화. 최근에 본 시험이 먼저 온다 */
export function getExamTrends(records: ExamRecord[]): ExamTrendItem[] {
  const byTitle = new Map<string, ExamRecord[]>();
  [...records].sort((a, b) => b.takenAt - a.takenAt).forEach((record) => byTitle.set(record.title, [record, ...(byTitle.get(record.title) ?? [])]));

  return [...byTitle]
    .filter(([, attempts]) => attempts.length > 1)
    .map(([title, attempts]) => ({
      title,
      attempts: attempts.map(({ takenAt, correct, total }) => {
        const { month, day } = parseDateKey(toKstDateKey(new Date(takenAt)));
        return { label: `${month}/${day}`, correct, total, rate: Math.round((correct / total) * 100) };
      }),
    }));
}

/** 시험마다 가장 최근 회차만 모아 낸 주제별 정답률. 낮은 순 */
export function getTopicAccuracy(records: ExamRecord[], limit = 8): { name: string; correct: number; total: number; rate: number }[] {
  const latest = new Map<string, ExamRecord>();
  records.forEach((record) => {
    if ((latest.get(record.title)?.takenAt ?? 0) < record.takenAt) latest.set(record.title, record);
  });

  const topics = new Map<string, { correct: number; total: number }>();
  [...latest.values()]
    .flatMap((record) => record.topics)
    .forEach(({ name, correct, total }) => {
      const sum = topics.get(name) ?? { correct: 0, total: 0 };
      topics.set(name, { correct: sum.correct + correct, total: sum.total + total });
    });

  return [...topics]
    .filter(([, { total }]) => total > 0)
    .map(([name, { correct, total }]) => ({ name, correct, total, rate: Math.round((correct / total) * 100) }))
    .sort((a, b) => a.rate - b.rate || a.name.localeCompare(b.name))
    .slice(0, limit);
}

/** 최근 몇 주 동안 다시 푼 문제 수. 기록을 시작하기 전 주는 뺀다 */
export function getWeeklyReviews(days: Pick<StudyDay, "dateKey" | "csReviewed">[], todayKey: string, weeks = 8): { label: string; count: number }[] {
  const reviewed = days.filter((day) => day.csReviewed > 0);
  const first = reviewed.map((day) => day.dateKey).sort()[0];
  if (!first) return [];

  return Array.from({ length: weeks }, (_, index) => getWeek(addDaysToDateKey(todayKey, (index - weeks + 1) * 7)))
    .filter((week) => week[6] >= first)
    .map((week) => {
      const { month, day } = parseDateKey(week[0]);
      const count = reviewed.filter(({ dateKey }) => dateKey >= week[0] && dateKey <= week[6]).reduce((sum, item) => sum + item.csReviewed, 0);
      return { label: `${month}/${day}`, count };
    });
}
