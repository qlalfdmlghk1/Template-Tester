import { useMemo } from "react";
import type { ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import AppIcon from "@/shared/ui/atoms/AppIcon/AppIcon";
import type { Company } from "@/entities/company/model/company.type";
import { getPracticeQuestions } from "@/entities/company/model/interview";
import type { ExamRecord } from "@/entities/exam-note/model/exam-note.type";
import type { SolveLog } from "@/entities/solve-log/model/solve-log.type";
import type { StudyDay } from "@/entities/study-day/model/study-day.type";
import { getExamProgress, getMonthlySolves, getSolveStudyDate } from "@/features/study-diary/model/diary";
import { getDailyCounts, getWeeklyResults } from "@/features/study-diary/model/record";
import { getMadeUpDates, getMonthReview } from "@/features/study-diary/model/routine";
import { StudyHeatmap } from "@/features/study-diary/ui/StudyHeatmap";
import { WeeklyGoalChart } from "@/features/study-diary/ui/WeeklyGoalChart";

interface StudyRecordProps {
  todayKey: string;
  now: number;
  logs: SolveLog[];
  records: ExamRecord[];
  days: StudyDay[];
  daysByDate: ReadonlyMap<string, StudyDay>;
  studied: ReadonlySet<string>;
  companies: Company[];
  /** 시작을 누르지 않고 JS 문법이나 면접을 공부한 날 */
  activityDates: string[];
  /** 맨 위에 보일 계획과 비교 */
  pace: ReactNode;
}

interface SummaryRow {
  label: string;
  value: string;
  note?: string;
  path?: string;
}

function getExamNote(change: number | null): string | undefined {
  if (change === null) return undefined;
  if (change === 0) return "지난번과 같아요";
  return `지난번보다 ${Math.abs(change)}문제 ${change > 0 ? "더" : "덜"} 맞혔어요`;
}

/** 모든 공부를 합쳐 본 기록. 자세한 내용은 각 메뉴에서 본다 */
export function StudyRecord({ todayKey, now, logs, records, days, daysByDate, studied, companies, activityDates, pace }: StudyRecordProps) {
  const navigate = useNavigate();

  // now는 자주 바뀌지만 차트까지 다시 그릴 필요는 없어, 오늘 한 개수가 바뀔 때만 새로 만든다
  const counts = getDailyCounts([...logs.map(getSolveStudyDate), ...activityDates], records, days, now);
  const countsKey = JSON.stringify([...counts]);
  const stableCounts = useMemo(() => new Map<string, number>(JSON.parse(countsKey)), [countsKey]);
  const weeklyKey = JSON.stringify(getWeeklyResults(daysByDate, new Set([...studied, ...getMadeUpDates(days, now)]), todayKey));
  const weekly = useMemo(() => JSON.parse(weeklyKey) as ReturnType<typeof getWeeklyResults>, [weeklyKey]);

  const month = getMonthReview(days, studied, todayKey);
  const solves = getMonthlySolves(logs.map((log) => log.dateKey), todayKey);
  const practiceCount = getPracticeQuestions(companies).length;

  const rows: SummaryRow[] = [
    {
      label: "이번 달 공부한 날",
      value: `${month.studiedDays}일`,
      note: month.startedDays > 0 ? `${month.startedDays}일 중 ${month.onTimeDays}일은 제시간에 마쳤어요` : undefined,
    },
    { label: "이번 달 코테", value: `${solves.current}문제`, note: `지난달 ${solves.previous}문제`, path: "/coding-calendar" },
    ...getExamProgress(records)
      .slice(0, 3)
      .map((exam) => ({ label: exam.title, value: `${exam.correct}/${exam.total}`, note: getExamNote(exam.change), path: "/theory?tab=records" })),
    { label: "연습 중인 면접 질문", value: `${practiceCount}개`, path: "/companies/research" },
  ];

  return (
    <div className="flex flex-col gap-3 sm:gap-4">
      {pace}
      <StudyHeatmap counts={stableCounts} todayKey={todayKey} />

      <div className="grid lg:grid-cols-2 items-start gap-3 sm:gap-4">
        <WeeklyGoalChart results={weekly} />

        <section aria-label="한눈에 보기" className="min-w-0 p-5 bg-surface rounded-lg shadow-card">
          <h2 className="text-lg font-bold tracking-tight text-text">한눈에 보기</h2>
          <ul className="mt-2 flex flex-col divide-y divide-border list-none">
            {rows.map(({ label, value, note, path }) => {
              const content = (
                <>
                  <span className="flex-1 min-w-0">
                    <span className="block text-sm text-text truncate">{label}</span>
                    {note && <span className="block mt-0.5 text-xs text-textSecondary">{note}</span>}
                  </span>
                  <span className="shrink-0 text-lg font-bold text-text tabular-nums">{value}</span>
                  <span className="shrink-0 w-4 text-gray-400">{path && <AppIcon name="chevron-right" size={16} />}</span>
                </>
              );

              return (
                <li key={label}>
                  {path ? (
                    <button type="button" onClick={() => navigate(path)} className="flex items-center gap-3 w-full min-h-[56px] py-2 text-left">
                      {content}
                    </button>
                  ) : (
                    <div className="flex items-center gap-3 min-h-[56px] py-2">{content}</div>
                  )}
                </li>
              );
            })}
          </ul>
        </section>
      </div>
    </div>
  );
}
