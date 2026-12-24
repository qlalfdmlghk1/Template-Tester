import { useState } from "react";
import type { ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import Navbar from "@/widgets/Navbar/Navbar";
import { StudyRecord } from "@/widgets/StudyRecord";
import AppButton from "@/shared/ui/atoms/AppButton/AppButton";
import { AppTabs } from "@/shared/ui/atoms/AppTabs";
import { useToast } from "@/shared/ui/molecules/AppToast";
import { WEEKDAY_LABELS, getStudyDateKey, getTodayKey, getWeek, getWeekday, parseDateKey } from "@/shared/lib/date";
import { useNow } from "@/shared/lib/useNow";
import { useSolveLogs } from "@/entities/solve-log/model/useSolveLogs";
import { getPracticeQuestions } from "@/entities/company/model/interview";
import { useCompanies } from "@/entities/company/model/useCompanies";
import type { DayAvailability, StudyDayPatch, TaskKind } from "@/entities/study-day/model/study-day.type";
import { getWeakTopics, isDue } from "@/features/exam-note/model/schedule";
import { useExamNotes } from "@/features/exam-note/model/useExamNotes";
import { getSolveStudyDate, getStudiedDates } from "@/features/study-diary/model/diary";
import {
  getAvailability,
  getDoneKinds,
  getPlan,
  getRemainingKinds,
  getRetryNotes,
  getTask,
  getWeekMessage,
  getWeekStatus,
  getWeekToCheck,
  isSessionDone,
} from "@/features/study-diary/model/routine";
import { useStudyDays } from "@/features/study-diary/model/useStudyDays";
import { useWrongNotes } from "@/entities/wrong-note/model/useWrongNotes";
import { MemoField } from "@/features/study-diary/ui/MemoField";
import { TodayPlan } from "@/features/study-diary/ui/TodayPlan";
import { TodoList } from "@/features/study-diary/ui/TodoList";
import { WeekCheck } from "@/features/study-diary/ui/WeekCheck";
import { WeekStrip } from "@/features/study-diary/ui/WeekStrip";

function Card({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section aria-label={title} className="p-5 bg-surface rounded-lg shadow-card">
      <h2 className="mb-2 text-lg font-bold tracking-tight text-text">{title}</h2>
      {children}
    </section>
  );
}

export default function Today() {
  const navigate = useNavigate();
  const { showToast } = useToast();
  const now = useNow();
  const todayKey = getStudyDateKey(new Date(now));
  const calendarKey = getTodayKey(new Date(now));
  // null이면 오늘을 본다 — 켜 둔 채 날이 바뀌어도 따라간다
  const [picked, setPicked] = useState<string | null>(null);
  const [tab, setTab] = useState<"today" | "record">("today");
  const [isEditingWeek, setIsEditingWeek] = useState(false);
  const { logs, isLoading: isLogsLoading } = useSolveLogs();
  const { notes, records, isLoading: isExamLoading } = useExamNotes();
  const { days, daysByDate, isLoading: isDiaryLoading, hasError, updateDay } = useStudyDays();
  const wrongNotes = useWrongNotes();
  const { companies } = useCompanies();

  const selected = picked ?? todayKey;
  const isToday = selected === todayKey;
  const { month, day } = parseDateKey(selected);
  const diary = daysByDate.get(selected);
  const isReady = !isLogsLoading && !isExamLoading && !isDiaryLoading && !hasError;

  const solveDates = new Set(logs.map(getSolveStudyDate));
  const studied = getStudiedDates(solveDates, records, days, now);
  const thisWeek = getWeek(todayKey);
  const thisWeekMessage = getWeekMessage(getWeekStatus(thisWeek, daysByDate, studied, todayKey));
  const weekToCheck = getWeekToCheck(now);
  const needsCheck = weekToCheck !== null && !daysByDate.get(weekToCheck)?.isWeekChecked;
  const checkWeek = isEditingWeek ? thisWeek : needsCheck ? getWeek(weekToCheck) : null;

  const dueCount = notes.filter((note) => isDue(note, calendarKey)).length;
  const weakTopics = getWeakTopics(notes);
  const plan = getPlan(thisWeek[0], days);
  const doneKinds = getDoneKinds(thisWeek, daysByDate, solveDates, now);
  const taskSource = {
    plan,
    done: doneKinds,
    csDueCount: dueCount,
    retryNotes: getRetryNotes(wrongNotes, days, thisWeek[0]),
    questions: getPracticeQuestions(companies),
    topics: weakTopics.map((topic) => topic.name),
    days,
    monday: thisWeek[0],
  };
  const done = [
    ...(diary?.sessions ?? [])
      .filter((session) => isSessionDone(session, now))
      .map((session) => ({ key: session.id, label: session.label, kind: "루틴" })),
    ...logs.filter((log) => getSolveStudyDate(log) === selected).map((log) => ({ key: log.id, label: log.title, kind: "코테" })),
    ...records
      .filter((record) => getStudyDateKey(new Date(record.takenAt)) === selected)
      .map((record) => ({ key: record.id, label: `${record.title} ${record.correct}/${record.total}`, kind: "시험" })),
    ...(diary?.csReviewed ? [{ key: "cs", label: `CS 오답 ${diary.csReviewed}문제 다시 풀기`, kind: "CS" }] : []),
  ];

  const save = async (dateKey: string, patch: StudyDayPatch) => {
    try {
      await updateDay(dateKey, patch);
    } catch (error) {
      console.error("공부 다이어리 저장 실패:", error);
      showToast("저장하지 못했어요. 잠시 후 다시 시도해 주세요.", "error");
    }
  };

  const saveWeek = (week: string[], choices: Record<string, DayAvailability>, nextPlan: TaskKind[]) => {
    setIsEditingWeek(false);
    week.slice(0, 5).forEach((dateKey, index) => save(dateKey, { availability: choices[dateKey], ...(index === 0 && { isWeekChecked: true, plan: nextPlan }) }));
  };

  return (
    <div className="min-h-screen bg-background">
      <Navbar />

      <div className="max-w-[1040px] mx-auto px-4 py-4 sm:px-6 sm:py-6">
        <AppTabs
          ariaLabel="Daily 보기"
          items={[
            { value: "today", label: "오늘" },
            { value: "record", label: "기록" },
          ]}
          value={tab}
          onChange={setTab}
        />

        {tab === "record" && (
          <div className="mt-4">
            <h1 className="sr-only">공부 기록</h1>
            {hasError && (
              <p role="alert" className="p-5 text-sm bg-surface rounded-lg shadow-card text-error">
                기록을 불러오지 못했어요. 새로고침해 주세요.
              </p>
            )}
            {!isReady && !hasError && <p className="p-5 text-sm bg-surface rounded-lg shadow-card text-textSecondary">불러오는 중...</p>}
            {isReady && (
              <StudyRecord
                todayKey={todayKey}
                now={now}
                logs={logs}
                records={records}
                days={days}
                daysByDate={daysByDate}
                studied={studied}
                companies={companies}
              />
            )}
          </div>
        )}

        {tab === "today" && (
          <>
            <h1 className="mt-7 mb-4 text-2xl md:text-[28px] leading-tight tracking-tight font-bold text-text">
              {month}월 {day}일 {WEEKDAY_LABELS[getWeekday(selected)]}요일
            </h1>

            <div className="grid lg:grid-cols-[3fr_2fr] items-start gap-3 sm:gap-4">
              <div className="flex flex-col min-w-0 gap-3 sm:gap-4">
                {!isReady && !hasError && (
                  <p className="p-5 text-sm bg-surface rounded-lg shadow-card text-textSecondary">불러오는 중...</p>
                )}
                {hasError && (
                  <p role="alert" className="p-5 text-sm bg-surface rounded-lg shadow-card text-error">
                    다이어리를 불러오지 못했어요. 새로고침해 주세요.
                  </p>
                )}

                {isReady && isToday && (
                  <TodayPlan
                    key={todayKey}
                    todayKey={todayKey}
                    now={now}
                    day={diary}
                    availability={getAvailability(todayKey, daysByDate)}
                    remaining={getRemainingKinds(plan, doneKinds)}
                    isStudied={studied.has(todayKey)}
                    weekMessage={thisWeekMessage}
                    getTask={(kind) => getTask(kind, taskSource)}
                    onChange={(patch) => save(todayKey, patch)}
                  />
                )}

                {isReady && checkWeek && (
                  <WeekCheck
                    key={checkWeek[0]}
                    title={`${checkWeek[0] > todayKey ? "다음 주" : "이번 주"}는 어떻게 할까요?`}
                    week={checkWeek}
                    initial={Object.fromEntries(checkWeek.slice(0, 5).map((dateKey) => [dateKey, getAvailability(dateKey, daysByDate)]))}
                    studied={studied}
                    initialPlan={getPlan(checkWeek[0], days)}
                    onSave={(choices, nextPlan) => saveWeek(checkWeek, choices, nextPlan)}
                    onClose={isEditingWeek ? () => setIsEditingWeek(false) : undefined}
                  />
                )}

                {isReady && !checkWeek && (
                  <WeekStrip
                    selected={selected}
                    todayKey={todayKey}
                    studied={studied}
                    status={getWeekStatus(getWeek(selected), daysByDate, studied, todayKey)}
                    message={thisWeek.includes(selected) ? thisWeekMessage : undefined}
                    isOff={(dateKey) => daysByDate.get(dateKey)?.isRested || getAvailability(dateKey, daysByDate) === "off"}
                    onEditWeek={thisWeek.includes(selected) ? () => setIsEditingWeek(true) : undefined}
                    onSelect={(dateKey) => setPicked(dateKey === todayKey ? null : dateKey)}
                  />
                )}

                {isToday && dueCount > 0 && (
                  <section aria-label="다시 풀 CS 오답" className="flex items-center justify-between gap-4 p-5 bg-surface rounded-lg shadow-card">
                    <p className="text-base text-text">
                      다시 풀 CS 오답 <span className="font-bold text-primary">{dueCount}문제</span>
                    </p>
                    <AppButton variant="outline" color="gray" onClick={() => navigate("/theory/review")}>
                      풀기
                    </AppButton>
                  </section>
                )}

                {!isDiaryLoading && !hasError && (
                  <Card title="따로 적은 할 일">
                    <TodoList key={selected} todos={diary?.todos ?? []} onChange={(todos) => save(selected, { todos })} />
                  </Card>
                )}
              </div>

              <div className="flex flex-col min-w-0 gap-3 sm:gap-4">
                <Card title="공부한 것">
                  {isLogsLoading || isExamLoading ? (
                    <p className="py-2 text-sm text-textSecondary">불러오는 중...</p>
                  ) : done.length === 0 ? (
                    <p className="py-2 text-sm text-textSecondary">공부를 마치거나 문제를 풀면 자동으로 기록돼요.</p>
                  ) : (
                    <ul className="list-none">
                      {done.map((item) => (
                        <li key={item.key} className="flex items-center gap-3 py-2 text-base text-text">
                          <span className="shrink-0 w-11 py-1 text-center text-xs font-semibold rounded-sm bg-brand-soft text-brand-ink">
                            {item.kind}
                          </span>
                          <span className="min-w-0 truncate">{item.label}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </Card>

                {!isDiaryLoading && !hasError && (
                  <Card title="메모">
                    <MemoField key={selected} memo={diary?.memo ?? ""} onSave={(memo) => save(selected, { memo })} />
                  </Card>
                )}
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
