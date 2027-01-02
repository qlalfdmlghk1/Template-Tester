import { useState } from "react";
import type { ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import Navbar from "@/widgets/Navbar/Navbar";
import { StudyRecord } from "@/widgets/StudyRecord";
import AppButton from "@/shared/ui/atoms/AppButton/AppButton";
import { AppTabs } from "@/shared/ui/atoms/AppTabs";
import { useToast } from "@/shared/ui/molecules/AppToast";
import { WEEKDAY_LABELS, addDaysToDateKey, getStudyDateKey, getTodayKey, getWeek, getWeekday, parseDateKey } from "@/shared/lib/date";
import { cn } from "@/shared/lib/cn";
import { useNow } from "@/shared/lib/useNow";
import { useTabParam } from "@/shared/lib/useTabParam";
import { useSolveLogs } from "@/entities/solve-log/model/useSolveLogs";
import type { Goal } from "@/entities/goal/model/goal.type";
import { useGoal } from "@/entities/goal/model/useGoal";
import { getPracticeQuestions, getUpcomingInterview } from "@/entities/company/model/interview";
import { useCompanies } from "@/entities/company/model/useCompanies";
import { useCodetreeSolves } from "@/entities/codetree/model/useCodetreeSolves";
import { PLANNED_PROBLEMS, getCodingState, getSolvedUrls } from "@/features/study-diary/model/codingPlan";
import type { DayChoice } from "@/features/study-diary/ui/DayChoicePicker";
import { CodingProgress } from "@/features/study-diary/ui/CodingProgress";
import { getFocusIds, getJsStage, getStudySteps } from "@/entities/js-test/model/jsTest";
import { AICE_IDS } from "@/entities/aice/model/items";
import { EMPTY_AICE, getAiceDetail, getLearnedCount } from "@/entities/aice/model/aiceStudy";
import { useAiceStudy } from "@/entities/aice/model/useAiceStudy";
import { RegisterNotice } from "@/features/aice/ui/RegisterNotice";
import { useJsTest } from "@/entities/js-test/model/useJsTest";
import { useAnswerRepo } from "@/entities/interview-answer/model/useAnswerRepo";
import { useInterviewAnswers } from "@/entities/interview-answer/model/useInterviewAnswers";
import type { StudyDayPatch, TaskKind } from "@/entities/study-day/model/study-day.type";
import { getWeakTopics, isDue } from "@/features/exam-note/model/schedule";
import { useExamNotes } from "@/features/exam-note/model/useExamNotes";
import { getPracticeQueue, getReviewProgress, getWeeklyAnswers } from "@/features/interview/model/practice";
import { getDayActivity, getDoneTasks } from "@/features/study-diary/model/activity";
import { PLAN_START, getDaysBetween, getAttendance, getPace, getPacePoints, getPlannedStudy } from "@/features/study-diary/model/pace";
import { getDailyProgress } from "@/features/study-diary/model/dailyProgress";
import { getClimb, getCodingCount, getJsCount, getMidItems } from "@/features/study-diary/model/horizon";
import { applyOutlook, getOutlook } from "@/features/study-diary/model/outlook";
import { useTodayPlan } from "@/features/study-diary/model/useTodayPlan";
import { getWeekProgress } from "@/features/study-diary/model/weekProgress";
import { getCommuteQuestions, getReviewTarget } from "@/features/study-diary/model/commute";
import { getSolveStudyDate, getStudiedDates } from "@/features/study-diary/model/diary";
import {
  AICE_REGISTER,
  TASK_LABELS,
  canLighten,
  createPastSession,
  isPastSession,
  getAvailability,
  getDoneKinds,
  getFill,
  getFillBlock,
  getHomeAt,
  getJsBlock,
  getNextJsBlock,
  getJsTitle,
  getLightBlock,
  getMinutesAfterHome,
  getPlansBlock,
  getMadeUpDates,
  getPlan,
  getRemainingKinds,
  getRetryNotes,
  getTaskBlock,
  getWeekMessage,
  getCheckedPaths,
  getProgress,
  getCodingLead,
  scheduleCoding,
  scheduleJsTest,
  getWeekPlan,
  getWeekStatus,
  getWeekToCheck,
  getWeekendBlock,
  isBedtime,
  isFillOver,
  isSessionDone,
  isFreeDay,
} from "@/features/study-diary/model/routine";
import { useStudyDays } from "@/features/study-diary/model/useStudyDays";
import { useWrongNotes } from "@/entities/wrong-note/model/useWrongNotes";
import { DayPlanCard } from "@/features/study-diary/ui/DayPlanCard";
import { MemoField } from "@/features/study-diary/ui/MemoField";
import { GoalPlan } from "@/features/study-diary/ui/GoalPlan";
import { getCarriedSteps, getDaySteps } from "@/features/study-diary/model/carry";
import { compareWeek } from "@/features/study-diary/model/weekCompare";
import { WeekHeader } from "@/features/study-diary/ui/WeekHeader";
import { getRoadmap } from "@/features/study-diary/model/roadmap";
import { WeekCompare } from "@/features/study-diary/ui/WeekCompare";
import { PaceCard } from "@/features/study-diary/ui/PaceCard";
import { TodayPlan } from "@/features/study-diary/ui/TodayPlan";
import { TodoList } from "@/features/study-diary/ui/TodoList";
import { WeekCheck } from "@/features/study-diary/ui/WeekCheck";
import { WeekBoard } from "@/features/study-diary/ui/WeekBoard";
import { WeekPlan } from "@/features/study-diary/ui/WeekPlan";
import { WeekProgress } from "@/features/study-diary/ui/WeekProgress";
import { WeekStrip } from "@/features/study-diary/ui/WeekStrip";

function Card({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section aria-label={title} className="p-5 bg-surface rounded-lg shadow-card">
      <h2 className="mb-2 text-lg font-bold tracking-tight text-text">{title}</h2>
      {children}
    </section>
  );
}

/** 주말에 연습하기로 한 면접 답변 수 */
const WEEKEND_ANSWERS = 2;
const NO_SOLVES: ReadonlySet<string> = new Set();
/** 나중에를 누른 주. 앱을 다시 열기 전까지는 다른 화면에 다녀와도 묻지 않는다 */
let snoozedWeek: string | null = null;

const TABS = ["today", "week", "goal", "record"] as const;

export default function Today() {
  const navigate = useNavigate();
  const { showToast } = useToast();
  const now = useNow();
  const todayKey = getStudyDateKey(new Date(now));
  const calendarKey = getTodayKey(new Date(now));
  // null이면 오늘을 본다 — 켜 둔 채 날이 바뀌어도 따라간다
  const [picked, setPicked] = useState<string | null>(null);
  const [tab, setTab] = useTabParam(TABS, "today");
  const [editingWeek, setEditingWeek] = useState<string[] | null>(null);
  const [snoozed, setSnoozed] = useState(snoozedWeek);
  const [planDate, setPlanDate] = useState<string | null>(null);
  const { logs, isLoading: isLogsLoading } = useSolveLogs();
  const { notes, records, isLoading: isExamLoading } = useExamNotes();
  const { days, daysByDate, isLoading: isDiaryLoading, hasError, updateDay } = useStudyDays();
  const wrongNotes = useWrongNotes();
  const { companies } = useCompanies();
  const { goal, hasError: hasGoalError, changeGoal } = useGoal();
  const { answers, isLoading: isAnswersLoading, hasError: hasAnswersError, updateAnswer, applyChanges } = useInterviewAnswers();
  // 면접 화면을 열지 않아도 레포에서 바뀐 질문이 여기에 보이게 맞춘다. 실패해도 저장해 둔 것으로 보여준다
  useAnswerRepo({ answers, isReady: !isAnswersLoading && !hasAnswersError, updateAnswer, applyChanges });
  const codetreeSolves = useCodetreeSolves();
  const jsTest = useJsTest();
  const aice = useAiceStudy();

  const selected = picked ?? todayKey;
  const isToday = selected === todayKey;
  const { month, day } = parseDateKey(selected);
  const diary = daysByDate.get(selected);
  const isReady = !isLogsLoading && !isExamLoading && !isDiaryLoading && !jsTest.isLoading && !aice.isLoading && !hasError;

  const isStarted = (daysByDate.get(todayKey)?.sessions.length ?? 0) > 0;
  const solvedUrls = codetreeSolves ? getSolvedUrls(codetreeSolves.map(({ title }) => title)) : undefined;
  // 오늘 시작하기 전에 푼 문제는 오늘 할 일에 체크된 채로 남긴다
  const settledSolves = (codetreeSolves ?? []).filter(({ solvedAt }) => isStarted || getStudyDateKey(new Date(solvedAt)) < todayKey);
  // 오늘은 한 문제만 풀어도 끝난 것으로 보이지 않게, 지난 날에만 친다
  const codetreeDates = (codetreeSolves ?? []).map(({ solvedAt }) => getStudyDateKey(new Date(solvedAt))).filter((dateKey) => dateKey < todayKey);
  const solveDates = new Set([...logs.map(getSolveStudyDate), ...codetreeDates]);
  const jsLog = jsTest.state?.log ?? [];
  const practicedDates = answers.flatMap(({ practicedOn }) => (practicedOn ? [practicedOn] : []));
  const todayJsLog = jsLog.filter(({ dateKey }) => dateKey === todayKey).at(-1);
  // 쉬는 날에는 JS 문법에 이어 면접 연습까지 해야 오늘 할 일을 마친 것이다
  const needsPractice = isFreeDay(todayKey, daysByDate.get(todayKey)) && practicedDates.filter((dateKey) => dateKey === todayKey).length < Math.min(WEEKEND_ANSWERS, answers.length);
  const activityDates = [...jsLog.map(({ dateKey }) => dateKey), ...practicedDates].filter((dateKey) => dateKey < todayKey || (todayJsLog !== undefined && !needsPractice));
  const studied = getStudiedDates([...solveDates, ...activityDates], records, days, now);
  const filledDates = new Set([...studied, ...getMadeUpDates(days, now)]);
  const thisWeek = getWeek(todayKey);
  const skippedUrls = new Set(days.flatMap(({ skippedProblems }) => skippedProblems));
  const coding = getCodingState({ solvedUrls: getSolvedUrls(settledSolves.map(({ title }) => title)), isKnown: codetreeSolves !== null, checkedUrls: getCheckedPaths(days), skippedUrls });
  const weekToCheck = getWeekToCheck(now);
  const isRunning = daysByDate.get(todayKey)?.sessions.some((session) => !isSessionDone(session, now)) ?? false;
  // 공부하는 중에는 묻지 않는다
  const needsCheck = weekToCheck !== null && weekToCheck !== snoozed && !isRunning && !daysByDate.get(weekToCheck)?.isWeekChecked;
  const checkWeek = editingWeek ?? (needsCheck ? getWeek(weekToCheck) : null);
  const planWeek = getWeek(planDate ?? todayKey);
  const isThisWeek = planWeek[0] === thisWeek[0];

  const dueCount = notes.filter((note) => isDue(note, calendarKey)).length;
  const weakTopics = getWeakTopics(notes);
  const plan = getPlan(thisWeek[0], days);
  const doneKinds = getDoneKinds(thisWeek, daysByDate, solveDates, now);
  const hasInterview = getUpcomingInterview(companies, todayKey) !== null;
  const interviewReview = getReviewProgress(answers, todayKey, hasInterview);
  const getCommute = (week: string[]) => getCommuteQuestions({ week, days: daysByDate, todayKey, answers, weekly: getWeeklyAnswers(answers, todayKey, hasInterview) });
  const todayCommute = getCommute(thisWeek).get(todayKey);
  const needsReview = todayCommute?.some((item) => !item.isDone) ?? false;
  // 오늘 볼 면접 질문이 남았으면 오늘은 아직 다 한 날로 치지 않는다. 잘 시간이 지나면 남은 것은 다음 날로 넘어간다
  const isReviewLeft = needsReview && !isBedtime(todayKey, now);
  const withoutToday = (dates: ReadonlySet<string>) => (isReviewLeft ? new Set([...dates].filter((dateKey) => dateKey !== todayKey)) : dates);
  const completedDates = withoutToday(filledDates);
  const thisWeekStatus = getWeekStatus(thisWeek, daysByDate, completedDates, todayKey);
  const thisWeekMessage = getWeekMessage({ ...thisWeekStatus, canFill: thisWeekStatus.canFill && !isFillOver(todayKey, daysByDate, now) });
  // 기록을 못 읽었으면 점검을 권하지 않고 코테 계획대로 간다
  const jsStage = jsTest.hasError ? undefined : getJsStage(jsTest.state);
  const jsDays = scheduleJsTest({ days: daysByDate, finishedDates: todayJsLog ? new Set([...filledDates, todayKey]) : filledDates, todayKey, now, steps: jsTest.hasError ? [] : getStudySteps(jsTest.state) });
  // 오늘 것을 다 했으면 내일 것으로 넘어가지 않고 오늘 한 것을 체크된 채로 둔다
  if (todayJsLog) jsDays.set(todayKey, todayJsLog);
  const todayJs = jsDays.get(todayKey);
  const taskSource = {
    jsStage,
    jsStep: todayJs,
    needsJsFocus: Boolean(jsTest.state?.focus) || (jsTest.state ? getFocusIds(jsTest.state).length > 0 : false),
    plan,
    done: doneKinds,
    csDueCount: dueCount,
    retryNotes: getRetryNotes(wrongNotes, days, thisWeek[0]),
    questions: getPracticeQuestions(companies),
    answers: getPracticeQueue(answers, todayKey, hasInterview),
    needsReview,
    // 다음에 외울 것은 오늘 얼마나 하는지에 달려 있어 오늘만 적는다
    getAiceDetail: (dateKey: string) => (dateKey === todayKey && !aice.hasError ? getAiceDetail(aice.state, dateKey) : null),
    topics: weakTopics.map((topic) => topic.name),
    days,
    monday: thisWeek[0],
    coding,
  };
  const remaining = getRemainingKinds(plan, doneKinds);
  const availability = getAvailability(todayKey, daysByDate);
  const fill = getFill(thisWeek, daysByDate, filledDates, todayKey, remaining);
  const isFree = isFreeDay(todayKey, daysByDate.get(todayKey));
  const homeAt = getHomeAt(todayKey, daysByDate);
  const freeMinutes = homeAt === null ? Infinity : getMinutesAfterHome(homeAt);
  const getChoice = (dateKey: string): DayChoice => {
    const home = getHomeAt(dateKey, daysByDate);
    return { availability: home === null ? getAvailability(dateKey, daysByDate) : "plans", homeAt: home, isHoliday: daysByDate.get(dateKey)?.isHoliday ?? false };
  };
  const jsBlock = todayJs ? getJsBlock(todayJs, availability === "light" ? 30 : Math.min(60, freeMinutes)) : null;
  // 오늘 것을 마쳤으면 방금 한 것이 아니라 다음 것을 권한다
  const nextJsStep = todayJsLog && !jsTest.hasError ? getStudySteps(jsTest.state)[0] : undefined;
  const taskJsBlock = todayJsLog ? (nextJsStep ? getNextJsBlock(nextJsStep) : null) : jsBlock;
  const fixedBlock = jsBlock && availability !== "ok" ? jsBlock : availability === "plans" && (isFree || freeMinutes < 60) ? getPlansBlock(todayKey, freeMinutes, remaining[0] ?? "new", taskSource, isFree) : availability === "light" ? getLightBlock(todayKey, taskSource, isFree) : isFree ? getWeekendBlock(todayKey, taskSource) : null;
  const schedule = scheduleCoding({ days: daysByDate, finishedDates: filledDates, todayKey, now, remaining, coding, jsDays });
  // 오답을 다시 풀 날까지 넣어 처음 계획과 같은 방법으로 셈한다
  const getForecast = (line = coding.line) =>
    scheduleCoding({ days: daysByDate, finishedDates: filledDates, todayKey, now, remaining, coding: { line, wrong: coding.wrong.length > 0 ? coding.wrong : PLANNED_PROBLEMS.slice(0, 1) }, jsDays });
  const forecast = getForecast();
  const optional = coding.line.filter(({ isOptional }) => isOptional);
  const trim = { count: optional.length, finishOn: optional.length > 0 ? getForecast(coding.line.filter(({ isOptional }) => !isOptional)).finishOn : null };
  const trimProblems = () => save(todayKey, { skippedProblems: [...(daysByDate.get(todayKey)?.skippedProblems ?? []), ...optional.map(({ url }) => url)] });
  const codingLead = getCodingLead(coding, skippedUrls, filledDates.has(todayKey) ? addDaysToDateKey(todayKey, 1) : todayKey);
  const codingProgress = getProgress(codetreeSolves ?? [], days);
  const progressDates = codingProgress.map(({ dateKey }) => dateKey);
  const solvedOrChecked = new Set(codingProgress.map(({ url }) => url));
  const dailyProgress = getDailyProgress({
    week: thisWeek,
    todayKey,
    jsTest: jsTest.state,
    solved: codingProgress,
    problems: PLANNED_PROBLEMS.filter(({ url }) => solvedOrChecked.has(url) || !skippedUrls.has(url)),
  });
  const jsDates = jsLog.map(({ dateKey }) => dateKey).sort();
  const outlook = getOutlook({ todayKey, ...dailyProgress });
  const pace = applyOutlook(getPace({
    todayKey,
    js: { isDone: jsStage === "done", startedOn: jsDates[0], lastOn: jsDates.at(-1), expectedEnd: [...jsDays.keys()].sort().at(-1) },
    coding: { startOn: progressDates[0] ?? [...forecast.byDate.keys()][0], finishOn: forecast.finishOn, lastOn: progressDates.at(-1), lead: codingLead },
    attendance: getAttendance(daysByDate, filledDates, todayKey),
  }), outlook);
  const activity = getDayActivity({ dateKey: todayKey, solvedUrls: solvedUrls ?? NO_SOLVES, jsTest: jsTest.state, answers, day: daysByDate.get(todayKey), csDueCount: dueCount, aice: aice.state });
  const getUnstartedSteps = (dateKey: string) => {
    if (!isFreeDay(dateKey, daysByDate.get(dateKey))) return [];
    const source = { ...taskSource, jsStep: undefined, needsReview: false };
    const home = getHomeAt(dateKey, daysByDate);
    const choice = getAvailability(dateKey, daysByDate);
    return choice === "ok" ? getWeekendBlock(dateKey, source).steps : choice === "plans" && home !== null ? getPlansBlock(dateKey, getMinutesAfterHome(home), "new", source, true).steps : [];
  };
  const carrySource = { days: daysByDate, todayKey, answers, aice: aice.state, getPlannedSteps: getUnstartedSteps };
  const carried = getCarriedSteps(carrySource);
  // 계획을 세운 주부터 이번 주까지만 견줄 것이 있다
  const canCompare = planWeek[6] >= PLAN_START && planWeek[0] <= thisWeek[0];
  const getComparison = () =>
    compareWeek({
      week: planWeek,
      todayKey,
      isTodayOver: isBedtime(todayKey, now),
      jsTest: jsTest.state,
      solved: codingProgress,
      skippedUrls,
      getDaySteps: (dateKey) => getDaySteps(dateKey, { ...carrySource, carried }),
    });
  const doneTasks = getDoneTasks({ jsLog, solves: codetreeSolves ?? [], answers, days });
  const getPlannedFor = (dateKey: string) => {
    if (isFreeDay(dateKey, daysByDate.get(dateKey))) return getPlannedStudy(dateKey, { kind: "weekend", label: getWeekendBlock(dateKey, { ...taskSource, jsStep: undefined }).title });
    const week = getWeek(dateKey);
    const kind = getRemainingKinds(getPlan(week[0], days), getDoneKinds(week, daysByDate, solveDates, now))[0] ?? "new";
    // JS 문법이 밀려 있으면 그날도 JS 문법을 할 차례였다
    const isJsLeft = jsStage !== undefined && jsStage !== "done";
    return getPlannedStudy(dateKey, isJsLeft ? { kind: "light", label: getJsTitle(jsStage) } : { kind, label: TASK_LABELS[kind] });
  };
  const getPlans = (week: string[]) =>
    getWeekPlan(week, {
      days: daysByDate,
      studied,
      filledDates,
      todayKey,
      now,
      remaining: week[0] === thisWeek[0] ? remaining : getPlan(week[0], days),
      taskSource,
      codingByDate: schedule.byDate,
      jsDays,
      doneTasks,
    });
  const done = [
    ...(diary?.sessions ?? [])
      .filter((session) => isSessionDone(session, now))
      .map((session) => ({ key: session.id, label: session.label, kind: "루틴" })),
    ...(doneTasks.get(selected) ?? []).map(({ area, tag, label, detail }, index) => ({ key: `auto-${index}`, label: detail ? `${label} (${detail})` : label, kind: area === "interview" ? "면접" : (tag ?? "코테") })),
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

  const todayProps = {
    todayKey,
    now,
    // 기록을 다 읽기 전에는 체크하거나 저장하지 않는다
    day: isReady ? daysByDate.get(todayKey) : undefined,
    availability,
    homeAt,
    isStudied: studied.has(todayKey),
    onChange: (patch: StudyDayPatch) => save(todayKey, patch),
  };
  const todayPlan = useTodayPlan({
    ...todayProps,
    fixedBlock,
    // 고른 공부를 다 끝냈으면 새 코테를 권한다. 같은 종류가 여러 번 남아도 한 번만 보인다
    // JS 문법을 점검하는 날에는 점검을 먼저 권한다
    taskBlocks: [...(taskJsBlock ? [taskJsBlock] : []), ...(remaining.length > 0 ? [...new Set(remaining)] : (["new"] as const)).map((kind) => getTaskBlock(kind, taskSource))]
      // 오답이 없으면 오답 푸는 날에도 다음 문제가 나와 새 코테와 같아진다
      .filter((block, index, blocks) => blocks.findIndex(({ title }) => title === block.title) === index),
    fill: fill && { ...getFillBlock(fill, taskSource), makeupFor: fill.makeupFor },
    carried,
    activity,
    jsStep: todayJs,
  });

  const saveWeek = (week: string[], choices: Record<string, DayChoice>, nextPlan: TaskKind[]) => {
    setEditingWeek(null);
    showToast("저장했어요. Weekly에서 바꿀 수 있어요.", "success");
    week.forEach((dateKey, index) => save(dateKey, { ...choices[dateKey], isRested: false, ...(choices[dateKey].availability !== "light" && { isLightened: false }), ...(index === 0 && { isWeekChecked: true, plan: nextPlan }) }));
  };

  const reviewTarget = getReviewTarget(getCommute(thisWeek), todayKey, interviewReview.total);
  const weekItems = getWeekProgress({ week: thisWeek, todayKey, jsTest: jsTest.state, progressDates, answers, review: { ...interviewReview, target: reviewTarget } });
  const midItems = getMidItems({ todayKey, ...getJsCount(jsTest.state, todayKey), coding: getCodingCount(codingProgress, skippedUrls, todayKey), answers, aice: { done: getLearnedCount(aice.state), total: AICE_IDS.length } });

  const handleGoalChange = async (patch: Partial<Goal>) => {
    try {
      await changeGoal(patch);
    } catch (error) {
      showToast("저장하지 못했어요. 잠시 후 다시 시도해 주세요.", "error");
      throw error;
    }
  };

  const isRegistering = todayKey >= AICE_REGISTER[0] && todayKey <= AICE_REGISTER[1];
  const aiceDaysToRegister = isRegistering && !aice.isLoading && !aice.hasError && !aice.state?.isRegistered ? getDaysBetween(todayKey, AICE_REGISTER[1]) : null;
  const pacePoints = getPacePoints({ todayKey, progressDates, byDate: forecast.byDate });
  const paceCard = <PaceCard pace={pace} outlook={outlook} progress={dailyProgress} todayKey={todayKey} points={pacePoints} />;

  const weekCheck = checkWeek && (
    <WeekCheck
      key={checkWeek[0]}
      title={`${checkWeek[0] > todayKey ? "다음 주" : "이번 주"}는 어떻게 할까요?`}
      week={checkWeek}
      initial={Object.fromEntries(checkWeek.map((dateKey) => [dateKey, getChoice(dateKey)]))}
      // 지난 날과 이미 공부한 오늘은 바꾸지 않는다
      lockedUntil={isStarted || studied.has(todayKey) ? todayKey : addDaysToDateKey(todayKey, -1)}
      closeLabel={editingWeek ? "닫기" : "나중에"}
      initialPlan={getPlan(checkWeek[0], days)}
      onSave={(choices, nextPlan) => saveWeek(checkWeek, choices, nextPlan)}
      onClose={() => {
        if (editingWeek) return setEditingWeek(null);
        snoozedWeek = checkWeek[0];
        setSnoozed(checkWeek[0]);
      }}
    />
  );

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      {isReady && weekCheck}

      <div className="max-w-[1120px] mx-auto px-4 py-4 sm:px-6 sm:py-6">
        <AppTabs
          ariaLabel="플래너 보기"
          items={[
            { value: "today", label: "Today" },
            { value: "week", label: "Weekly" },
            { value: "goal", label: "Roadmap" },
            { value: "record", label: "History" },
          ]}
          value={tab}
          onChange={setTab}
        />

        {aiceDaysToRegister !== null && (
          <RegisterNotice
            daysLeft={aiceDaysToRegister}
            onRegister={() =>
              aice
                .update((prev) => ({ ...(prev ?? EMPTY_AICE), isRegistered: true }))
                .catch(() => showToast("저장하지 못했어요. 잠시 후 다시 시도해 주세요.", "error"))
            }
          />
        )}

        {tab === "record" && (
          <div className="mt-4">
            <h1 className="sr-only">History</h1>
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
                activityDates={activityDates}
                pace={<PaceCard pace={pace} outlook={outlook} progress={dailyProgress} todayKey={todayKey} points={pacePoints} isWide />}
              />
            )}
          </div>
        )}

        {tab === "goal" && (
          <div className="mt-4">
            <h1 className="sr-only">Roadmap</h1>
            {(hasError || hasGoalError) && (
              <p role="alert" className="p-5 text-sm bg-surface rounded-lg shadow-card text-error">
                계획을 불러오지 못했어요. 새로고침해 주세요.
              </p>
            )}
            {(!isReady || !goal) && !hasError && !hasGoalError && <p className="p-5 text-sm bg-surface rounded-lg shadow-card text-textSecondary">불러오는 중...</p>}
            {isReady && goal && <GoalPlan climb={getClimb({ todayKey, progress: dailyProgress, doneIds: goal.doneIds, studied })} goal={goal} pace={pace} weeks={getRoadmap({ todayKey, jsTest: jsTest.state, solved: codingProgress, skippedUrls })} midItems={midItems} onChangeGoal={handleGoalChange} />}
          </div>
        )}

        {tab === "week" && (
          <div className="mt-4">
            <WeekHeader
              week={planWeek}
              todayKey={todayKey}
              onMove={(amount) => setPlanDate(addDaysToDateKey(planWeek[0], amount * 7))}
              onEdit={isReady && planWeek[0] >= thisWeek[0] && planWeek[0] <= addDaysToDateKey(thisWeek[0], 7) ? () => setEditingWeek(planWeek) : undefined}
            />
            {hasError && (
              <p role="alert" className="p-5 text-sm bg-surface rounded-lg shadow-card text-error">
                계획을 불러오지 못했어요. 새로고침해 주세요.
              </p>
            )}
            {!isReady && !hasError && <p className="p-5 text-sm bg-surface rounded-lg shadow-card text-textSecondary">불러오는 중...</p>}
            {isReady && (
              <div className="flex flex-col gap-3 sm:gap-4">
                {isThisWeek && (
                  <WeekBoard
                    today={todayPlan}
                    todayKey={todayKey}
                    days={getComparison()}
                    ahead={getPlans(thisWeek).filter(({ dateKey, status }) => dateKey > todayKey && status === "planned")}
                    commuteQuestions={getCommute(thisWeek)}
                    solvedUrls={solvedUrls}
                    progress={<WeekProgress items={weekItems} isCompact />}
                  />
                )}
                {canCompare && <WeekCompare days={getComparison()} todayKey={todayKey} />}
                {/* 이번 주는 보드에서 본다 */}
                {!isThisWeek && <WeekPlan plans={getPlans(planWeek)} todayKey={todayKey} solvedUrls={solvedUrls} commuteQuestions={getCommute(planWeek)} isReviewLeft={isReviewLeft} />}
                {solvedUrls && (
                    <CodingProgress
                      solvedCount={solvedUrls.size}
                      totalCount={PLANNED_PROBLEMS.filter(({ url }) => solvedUrls.has(url) || !skippedUrls.has(url)).length}
                      paceTitle={pace.title}
                      finishOn={pace.finishOn}
                      wrong={coding.wrong}
                      trim={trim}
                      skippedCount={skippedUrls.size}
                      onTrim={trimProblems}
                      onRestore={() => days.filter(({ skippedProblems }) => skippedProblems.length > 0).forEach(({ dateKey }) => save(dateKey, { skippedProblems: [] }))}
                    />
                )}
              </div>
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

                {isReady && (
                  // 한 주의 카드를 겹쳐 두어, 어느 날을 골라도 카드 높이가 같다
                  <div className="grid grid-cols-1">
                    {getPlans(getWeek(selected)).map((plan) => (
                      <div key={plan.dateKey} className={cn("flex flex-col col-start-1 row-start-1 min-w-0", plan.dateKey !== selected && "invisible")}>
                        {plan.dateKey === todayKey ? (
                          <TodayPlan
                            {...todayProps}
                            plan={todayPlan}
                            canLighten={canLighten(thisWeek, daysByDate, todayKey)}
                            weekMessage={thisWeekMessage}
                            commute={todayCommute}
                            doneTasks={doneTasks.get(todayKey) ?? []}
                          />
                        ) : (
                          <DayPlanCard
                            plan={plan}
                            solvedUrls={solvedUrls}
                            onBackToToday={() => setPicked(null)}
                            planned={plan.status === "missed" ? getPlannedFor(plan.dateKey) : undefined}
                            onRecord={(study) => save(plan.dateKey, { sessions: [...(daysByDate.get(plan.dateKey)?.sessions ?? []), createPastSession(plan.dateKey, study)] })}
                            onUndoRecord={
                              daysByDate.get(plan.dateKey)?.sessions.some(isPastSession)
                                ? () => save(plan.dateKey, { sessions: (daysByDate.get(plan.dateKey)?.sessions ?? []).filter((session) => !isPastSession(session)) })
                                : undefined
                            }
                          />
                        )}
                      </div>
                    ))}
                  </div>
                )}

                {isReady && (
                  <WeekStrip
                    selected={selected}
                    todayKey={todayKey}
                    studied={withoutToday(studied)}
                    status={getWeekStatus(getWeek(selected), daysByDate, completedDates, todayKey)}
                    message={thisWeek.includes(selected) ? thisWeekMessage : undefined}
                    getAvailability={(dateKey) => getAvailability(dateKey, daysByDate)}
                    filledDates={completedDates}
                    holidays={new Set(days.filter((day) => day.isHoliday).map((day) => day.dateKey))}
                    onSelect={(dateKey) => setPicked(dateKey === todayKey ? null : dateKey)}
                  >
                    {thisWeek.includes(selected) && <WeekProgress items={weekItems} className="mt-4" />}
                  </WeekStrip>
                )}

                {/* 넓은 화면에서는 비어 있는 오른쪽에 둔다 */}
                {isReady && isToday && <div className="lg:hidden">{paceCard}</div>}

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
                  <Card title="나의 추가 학습">
                    <TodoList key={selected} todos={diary?.todos ?? []} onChange={(todos) => save(selected, { todos })} />
                  </Card>
                )}
              </div>

              <div className="flex flex-col min-w-0 gap-3 sm:gap-4">
                {isReady && isToday && <div className="hidden lg:block">{paceCard}</div>}
                <Card title="학습 내역">
                  {isLogsLoading || isExamLoading ? (
                    <p className="py-2 text-sm text-textSecondary">불러오는 중...</p>
                  ) : done.length === 0 ? (
                    <p className="py-2 text-sm text-textSecondary">학습을 마치거나 문제를 풀면 자동으로 기록돼요.</p>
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
