import { WEEKDAY_LABELS, addDaysToDateKey, getWeekday } from "@/shared/lib/date";
import { CODETREE_URL, chunkProblems, getCodingPlan, getUnsolvedProblems } from "./codingPlan";
import type { CodingProblem } from "./codingPlan";
import { ANSWER_GUIDE, INTERVIEW_BANK, INTERVIEW_GUIDE } from "./interviewBank";
import type { PracticeQuestion } from "@/entities/company/model/interview";
import type { WrongNote } from "@/entities/wrong-note/model/wrong-note.type";
import type { DayAvailability, StudyDay, StudySession, StudyStep, TaskKind } from "@/entities/study-day/model/study-day.type";

const MINUTE_MS = 60 * 1000;
const HOUR_MS = 60 * MINUTE_MS;
/** 늦게 시작해도 이만큼은 한다 */
const MIN_SESSION_MINUTES = 30;
/** 마치기를 조금 늦게 눌러도 끝낼 시간을 지킨 것으로 본다 */
const END_GRACE_MS = 10 * MINUTE_MS;

/** 이날부터 시험까지 주말은 AICE만 한다 */
const AICE_FOCUS_FROM = "2027-02-20";
const AICE_EXAM = "2027-03-27";

/** 이틀 배우고, 막힌 것을 다시 풀고, 이어서 배운다 */
export const DEFAULT_PLAN: TaskKind[] = ["new", "new", "retry", "new"];
/** 날마다 풀 문제를 정하기 전의 기본 구성. 그때 저장한 주는 새 기본 구성으로 본다 */
const OLD_DEFAULT_PLAN = "retry,new,retry,new";
const OLD_PLAN_UNTIL = "2026-12-28";

type DayMap = ReadonlyMap<string, StudyDay>;

export function isWeekend(dateKey: string): boolean {
  return getWeekday(dateKey) % 6 === 0;
}

function isFriday(dateKey: string): boolean {
  return getWeekday(dateKey) === 5;
}

/** 고르지 않은 날은 보통, 스터디가 있는 수요일은 가볍게 */
export function getAvailability(dateKey: string, days: DayMap): DayAvailability {
  const day = days.get(dateKey);
  if (day?.isRested) return "off";
  return day?.availability ?? (getWeekday(dateKey) === 3 ? "light" : "ok");
}

/** 평일의 시작·종료 시각 — 밤 12시에 끝난다. 보통 1시간, 가벼운 날 30분, 채울 날이 있는 금요일 2시간. 주말은 자유라 null */
export function getStudyHours(dateKey: string, availability: DayAvailability, hasFill = true): { startsAt: number; endsAt: number } | null {
  if (isWeekend(dateKey)) return null;
  const endsAt = Date.parse(`${dateKey}T23:59:59.999+09:00`) + 1;
  const hours = availability === "light" ? 0.5 : isFriday(dateKey) && hasFill ? 2 : 1;
  return { startsAt: endsAt - hours * HOUR_MS, endsAt };
}

/** 지금 시작하면 끝낼 시각. 밤 12시를 넘기지 않되, 너무 늦었으면 30분만 한다 */
export function getSessionEnd(dateKey: string, availability: DayAvailability, minutes: number, now: number): number {
  const end = now + minutes * MINUTE_MS;
  const hours = getStudyHours(dateKey, availability);
  if (!hours) return end;
  return Math.min(end, Math.max(now + MIN_SESSION_MINUTES * MINUTE_MS, hours.endsAt));
}

export function isSessionDone(session: StudySession, now: number): boolean {
  return session.endedAt !== null || now >= session.endsAt;
}

export function isEndedOnTime(session: StudySession): boolean {
  return session.endedAt !== null && session.endedAt <= session.endsAt + END_GRACE_MS;
}

/** "밤 11시 30분"처럼 읽는 시각 (KST) */
export function formatClock(time: number): string {
  const date = new Date(time + 9 * HOUR_MS);
  const hour = date.getUTCHours();
  const minute = date.getUTCMinutes();
  const period = hour === 0 || hour >= 21 ? "밤" : hour < 6 ? "새벽" : hour < 12 ? "오전" : hour < 18 ? "오후" : "저녁";
  return `${period} ${hour % 12 || 12}시${minute ? ` ${minute}분` : ""}`;
}

/** 금요일에 대신 채운 날 */
export function getMadeUpDates(days: StudyDay[], now: number): string[] {
  return days.flatMap((day) => day.sessions.flatMap((session) => (session.makeupFor && isSessionDone(session, now) ? [session.makeupFor] : [])));
}

export interface WeekStatus {
  /** 이번 주에 하기로 한 평일 (쉬기로 한 날은 뺀다) */
  goal: number;
  filled: number;
  /** 아직 공부할 수 있는 평일 (오늘 포함) */
  remaining: number;
  /** 못 한 날을 금요일에 채울 수 있는지 */
  canFill: boolean;
  /** 이번 주에 하기로 한 주말 (쉬기로 한 날은 뺀다) */
  weekendGoal: number;
  weekendFilled: number;
}

/** 하기로 했는데 못 한 월~목 */
function getMissedDates(week: string[], days: DayMap, filledDates: ReadonlySet<string>, todayKey: string): string[] {
  return week.slice(0, 4).filter((dateKey) => dateKey < todayKey && !filledDates.has(dateKey) && getAvailability(dateKey, days) !== "off");
}

/** 금요일에 채우는 시간이 남아 있는지. 가벼운 날로 바꾸면 채우지 않는다 */
function hasFillSlot(friday: string, days: DayMap): boolean {
  return getAvailability(friday, days) === "ok" && !days.get(friday)?.sessions.some((session) => session.isFill);
}

/** filledDates — 공부했거나 금요일에 대신 채운 날 */
export function getWeekStatus(week: string[], days: DayMap, filledDates: ReadonlySet<string>, todayKey: string): WeekStatus {
  const isPlanned = (dateKey: string) => filledDates.has(dateKey) || getAvailability(dateKey, days) !== "off";
  const planned = week.slice(0, 5).filter(isPlanned);

  return {
    goal: planned.length,
    filled: planned.filter((dateKey) => filledDates.has(dateKey)).length,
    remaining: planned.filter((dateKey) => dateKey >= todayKey && !filledDates.has(dateKey)).length,
    canFill: todayKey <= week[4] && hasFillSlot(week[4], days) && getMissedDates(week, days, filledDates, todayKey).length > 0,
    weekendGoal: week.slice(5).filter(isPlanned).length,
    weekendFilled: week.slice(5).filter((dateKey) => filledDates.has(dateKey)).length,
  };
}

/** 금요일에 정한 시간이 끝나 더 채울 수 없는지 */
export function isFillOver(todayKey: string, days: DayMap, now: number): boolean {
  const hours = getStudyHours(todayKey, getAvailability(todayKey, days));
  return isFriday(todayKey) && hours !== null && now >= hours.endsAt;
}

/** 놓친 날을 탓하지 않고 지금부터 할 수 있는 만큼을 알려 준다 */
export function getWeekMessage({ goal, filled, remaining, canFill }: WeekStatus): string {
  if (goal === 0) return "이번 주 평일은 쉬어 가요";
  if (filled >= goal) return "이번 주 계획을 다 했어요!";
  if (canFill) return "못 한 날은 금요일에 채워요";
  if (remaining === 0) return filled > 0 ? `평일에 ${filled}일 공부했어요` : "월요일에 새로 시작해요";
  if (filled + remaining < goal) return `이번 주 ${filled + remaining}일까지 할 수 있어요`;
  return `${remaining}일 더 하면 이번 주 계획을 다 해요`;
}

/** 오늘을 가벼운 날로 바꿀 수 있는지 — 보통 날만, 평일과 주말에 한 번씩 */
export function canLighten(week: string[], days: DayMap, todayKey: string): boolean {
  return getAvailability(todayKey, days) === "ok" && !week.some((dateKey) => isWeekend(dateKey) === isWeekend(todayKey) && days.get(dateKey)?.isLightened);
}

export interface Fill {
  kind: TaskKind;
  makeupFor: string;
}

/** 금요일에 하루 할 일을 마치고 이어서 할 1시간. 밀린 날이 없으면 하지 않는다 */
export function getFill(week: string[], days: DayMap, filledDates: ReadonlySet<string>, todayKey: string, remaining: TaskKind[]): Fill | null {
  if (!isFriday(todayKey) || !hasFillSlot(todayKey, days)) return null;
  const missed = getMissedDates(week, days, filledDates, todayKey);
  const normal = missed.find((dateKey) => getAvailability(dateKey, days) === "ok");
  if (normal) return { kind: remaining[0] ?? "new", makeupFor: normal };
  return missed[0] ? { kind: "cs", makeupFor: missed[0] } : null;
}

/** 그 주에 할 공부. 따로 고르지 않은 주는 가장 최근에 고른 구성을 잇는다 */
export function getPlan(monday: string, days: StudyDay[]): TaskKind[] {
  const latest = days.filter((day) => day.plan && day.dateKey <= monday).sort((a, b) => b.dateKey.localeCompare(a.dateKey))[0];
  if (!latest?.plan || (latest.dateKey <= OLD_PLAN_UNTIL && latest.plan.join() === OLD_DEFAULT_PLAN)) return DEFAULT_PLAN;
  return latest.plan;
}

/** 고른 횟수를 날짜 순서로 늘어놓는다. 오답은 새 코테를 푼 뒤에 오고, CS와 면접은 코테 사이에 끼운다 */
export function arrangePlan(counts: Record<TaskKind, number>): TaskKind[] {
  const repeat = (kind: TaskKind) => Array<TaskKind>(counts[kind]).fill(kind);
  const gap = Math.ceil(counts.new / (counts.retry + 1));
  const news = repeat("new");
  const coding = [...repeat("retry").flatMap((kind) => [...news.splice(0, gap), kind]), ...news];
  const others = [...repeat("cs"), ...repeat("explain")];
  return Array.from({ length: Math.max(coding.length, others.length) }, (_, index) => [coding[index], others[index]].filter(Boolean)).flat();
}

/** 이번 주 평일에 끝낸 공부. 시작을 누르지 않고 한 코테와 CS 복습도 하나씩 친다 */
export function getDoneKinds(week: string[], days: DayMap, solveDates: ReadonlySet<string>, now: number): TaskKind[] {
  return week.slice(0, 5).flatMap((dateKey) => {
    const day = days.get(dateKey);
    const sessions = day?.sessions ?? [];
    if (sessions.length > 0) {
      return sessions.filter((session) => isSessionDone(session, now)).flatMap(({ kind }) => (kind === "weekend" || kind === "light" ? [] : [kind]));
    }
    return [...(solveDates.has(dateKey) ? (["new"] as const) : []), ...(day?.csReviewed ? (["cs"] as const) : [])];
  });
}

/** 구성에서 끝낸 만큼 뺀 나머지 */
export function getRemainingKinds(plan: TaskKind[], done: TaskKind[]): TaskKind[] {
  const left = [...done];
  return plan.filter((kind) => {
    const index = left.indexOf(kind);
    if (index === -1) return true;
    left.splice(index, 1);
    return false;
  });
}

/** 다시 풀 오답 — 지난 주말에 틀린 것 먼저, 그다음 최근 것. 지난주까지 다시 푼 문제는 뺀다 */
export function getRetryNotes(notes: WrongNote[], days: StudyDay[], monday: string): WrongNote[] {
  const weekend = [addDaysToDateKey(monday, -2), addDaysToDateKey(monday, -1)];
  const retried = new Set(days.filter((day) => day.dateKey < monday).flatMap((day) => day.sessions.map((session) => session.target)));

  return notes
    .filter((note) => note.id && note.result !== "correct" && note.date < monday && !retried.has(note.id))
    .sort((a, b) => Number(weekend.includes(b.date)) - Number(weekend.includes(a.date)) || b.date.localeCompare(a.date));
}

export interface Task {
  kind: TaskKind;
  label: string;
  /** 구체적으로 무엇을 할지. 없으면 null */
  detail: string | null;
  target: string | null;
  path: string | null;
  /** 답에 꼭 넣을 것 */
  hint?: string;
  /** 풀 코드트리 문제 */
  problems?: CodingProblem[];
  /** problems가 아직 혼자 못 푼 문제인지 */
  isUnsolved?: boolean;
}

export interface TaskSource {
  plan: TaskKind[];
  /** 이번 주에 끝낸 공부 — 같은 종류를 두 번 할 때 다음 것을 준다 */
  done: TaskKind[];
  retryNotes: WrongNote[];
  /** 오늘 다시 풀 CS 오답 수 */
  csDueCount: number;
  /** 면접에서 대답 못 해 다시 연습할 질문 */
  /** 준비한 면접 답변을 연습할 순서로 */
  answers?: { id: string; question: string }[];
  /** 오늘 볼 면접 답변을 아직 못 봤는지 */
  needsReview?: boolean;
  questions: PracticeQuestion[];
  /** 약한 주제 순 */
  topics: string[];
  days: StudyDay[];
  monday: string;
  /** 혼자 풀어 제출한 코드트리 문제. 아직 모르면 없다 */
  solvedUrls?: ReadonlySet<string>;
}

/** 연습할 면접 질문을 할 순서로 — 실제 면접에서 막힌 질문, 그다음 자주 나오는 질문과 약한 CS 주제를 번갈아. 이번 주에 한 만큼 건너뛴다 */
function getInterviewTasks({ done, answers, questions, topics, days, monday }: TaskSource): Task[] {
  const lastPracticed = new Map<string, string>();
  days
    .filter((day) => day.dateKey < monday)
    .forEach((day) =>
      day.sessions
        .flatMap(({ target, steps }) => [target, ...steps.filter((step) => step.isDone).map((step) => step.target)])
        .forEach((id) => id && day.dateKey > (lastPracticed.get(id) ?? "") && lastPracticed.set(id, day.dateKey)),
    );
  const toTask = (target: string, detail: string, path: string | null, hint?: string): Task => ({ kind: "explain", label: "면접 대비", detail, target, path, ...(hint && { hint }) });

  // 대답 못 한 질문은 2주가 지나면 다시 나온다
  const since = addDaysToDateKey(monday, -14);
  const missed = questions
    .filter((item) => (lastPracticed.get(item.id) ?? "") < since)
    .map((item) => toTask(item.id, `${item.question} (${item.companyName})`, `/companies/research/${item.companyId}`));
  if (answers?.length) return [...missed, ...answers.map(({ id, question }) => toTask(id, question, `/interview?q=${id}`))];

  const common = INTERVIEW_BANK.flatMap(({ id, question, hint }, index) => [
    toTask(id, question, null, hint),
    ...(topics[index] ? [toTask(topics[index], `${topics[index]} 설명하기`, "/theory", "뜻, 필요한 이유, 예시 하나")] : []),
  ]).sort((a, b) => (lastPracticed.get(a.target ?? "") ?? "").localeCompare(lastPracticed.get(b.target ?? "") ?? ""));

  return [...missed, ...common].slice(done.filter((kind) => kind === "explain").length);
}

/** 준비한 답변 하나를 연습하는 시간 */
const ANSWER_MINUTES = 20;
/** 주말 하루에 연습할 답변 수 */
const WEEKEND_ANSWERS = 2;

/** 무엇을 어떻게 연습할지 적은 순서. 준비한 답변이 있으면 질문마다 20분, 없으면 30분 */
function getInterviewSteps(source: TaskSource, count: number, minutes = 30): StudyStep[] {
  if (source.answers?.length) {
    const size = Math.min(Math.round((count * minutes) / ANSWER_MINUTES), source.answers.length);
    return [{ label: `면접 대비: 내 답변 ${size}개 연습하기`, minutes: size * ANSWER_MINUTES, path: "/interview", guide: ANSWER_GUIDE }];
  }
  return getInterviewTasks(source)
    .slice(0, count)
    .map(({ detail, target, path, hint }) => ({ label: `면접 대비: ${detail}`, minutes, path, target, guide: INTERVIEW_GUIDE, ...(hint && { hint }) }));
}

const isCoding = (kind: TaskKind) => kind === "new" || kind === "retry";

/** 이번 주까지 풀 차례가 지났는데 혼자 못 푼 문제 */
export function getUnsolved({ monday, done, solvedUrls }: TaskSource, isSaturdayOver = false): CodingProblem[] {
  return solvedUrls ? getUnsolvedProblems(monday, done.filter(isCoding).length, isSaturdayOver, solvedUrls) : [];
}

/** 막힌 문제를 다시 풀 때 한 번에 권하는 수 */
const RETRY_COUNT = 3;

/** 그 주에 정해 둔 코테. index는 그 주에 코테를 몇 번 했는지 — 못 한 날이 있어도 건너뛰지 않고 이어서 푼다 */
function getCodingTask(kind: TaskKind, source: TaskSource, monday: string, index: number): Task | null {
  const week = getCodingPlan(monday);
  if (!week) return null;
  const task = { kind, detail: null, target: null, path: CODETREE_URL };
  const unsolved = getUnsolved(source);

  // 문제를 정해 두지 않은 주에는 못 푼 문제를 앞에서부터 나눠 푼다
  if (week.sets.every((set) => set.length === 0)) {
    // 한 문제에 한 주를 다 쓰지 않게, 못 풀었어도 다음 묶음으로 넘어가고 끝까지 가면 처음으로 돌아온다
    const chunks = chunkProblems(unsolved, 40);
    return { ...task, kind: "new", label: `${week.topic} 풀기`, problems: chunks[index % chunks.length] ?? [] };
  }
  if (kind !== "retry") return { ...task, label: `${week.topic} 풀기`, problems: week.sets[index] ?? [] };
  const retries = unsolved.slice(-RETRY_COUNT);
  return { ...task, label: "코테 오답 풀기", problems: retries.length > 0 ? retries : (week.sets[index] ?? []), isUnsolved: retries.length > 0 };
}

/** 공부 종류를 이번 주에 실제로 풀 문제·개념과 잇는다 */
export function getTask(kind: Task["kind"], source: TaskSource): Task {
  const { plan, done, retryNotes, csDueCount } = source;
  const newProblem: Task = { kind, label: "새 코테 풀기", detail: null, target: null, path: null };
  const count = (kinds: TaskKind[], target: TaskKind) => kinds.filter((item) => item === target).length;

  const getRetry = (index: number, note = retryNotes[index]): Task =>
    note
      ? { kind, label: "코테 오답 풀기", detail: note.title, target: note.id ?? null, path: `/wrong-notes/${note.id}` }
      : { ...newProblem, label: "풀었던 코테 다시 풀기", detail: "코드트리에서 가물가물한 문제를 하나 골라요" };

  const coding = isCoding(kind) ? getCodingTask(kind, source, source.monday, done.filter(isCoding).length) : null;
  if (coding) return coding;
  if (kind === "retry") return getRetry(count(done, "retry"));
  if (kind === "cs") {
    // 오늘 풀 CS 오답이 없으면, 다시 풀기로 잡아 둔 것 다음 코테 오답을 준다
    if (csDueCount === 0) return getRetry(Math.max(count(plan, "retry"), count(done, "retry")));
    return { kind, label: "CS 오답 풀기", detail: `${csDueCount}문제가 기다리고 있어요`, target: null, path: "/theory/review" };
  }
  if (kind === "explain") return getInterviewTasks(source)[0];
  return newProblem;
}

/** 시작을 한 번 눌러 하는 공부 */
export interface StudyBlock {
  kind: StudySession["kind"];
  title: string;
  detail: string | null;
  target: string | null;
  steps: StudyStep[];
}

/** 처음 10분에 떠올릴 것 — 이동할 때 못 본 면접 답변, CS 오답, 없으면 면접 질문이나 개념. 본 공부와 겹치지 않게 고른다 */
function getRecallStep(source: TaskSource, mainKind: TaskKind | null): StudyStep {
  if (source.needsReview) return { label: "면접 답변 보고 다듬기", minutes: 10, path: "/interview" };
  if (source.csDueCount > 0 && mainKind !== "cs") return { label: "CS 오답 떠올리기", minutes: 10, path: "/theory/review" };
  const talk = getTask("explain", source);
  if (talk.target && mainKind !== "explain") return { label: `말로 답해 보기: ${talk.detail}`, minutes: 10, path: talk.path };
  return { label: "지난번에 푼 문제 떠올리기", minutes: 10, path: null };
}

/** 정해 둔 코드트리 문제를 푸는 순서. 막힌 문제를 다시 푸는 날에는 고를 문제를 함께 준다 */
function getCodingSteps({ kind, label, path, problems = [], isUnsolved }: Task, minutes: number): StudyStep[] {
  if (kind === "retry") {
    const guide = isUnsolved ? "답을 보지 않고 하나 골라 풀기" : problems.length > 0 ? "막힌 문제가 없으면 아래 문제 풀기" : "막힌 문제가 없으면 이번 주 문제 하나를 안 보고 다시 풀기";
    return [{ label, minutes, path, guide: [guide], links: problems.map(({ title, minutes: time, url }) => ({ label: `${title} (${time}분)`, path: url })) }];
  }
  if (problems.length === 0) return [{ label, minutes, path }];
  const steps: StudyStep[] = problems.map(({ title, minutes: time, url }) => ({ label: title, minutes: time, path: url }));
  steps[0].guide = ["20분 넘게 막히면 정답을 보고, 제출하지 말고 체크만 하기"];
  const left = minutes - getTotalMinutes(steps);
  return left >= 10 ? [...steps, { label: "같은 단원에서 이어서 풀기", minutes: left, path }] : steps;
}

/** 제출한 문제는 누르지 않아도 체크된 것으로 보인다 */
export function checkSolvedSteps(steps: StudyStep[], solvedUrls: ReadonlySet<string>): StudyStep[] {
  return steps.map((step) => (step.path && solvedUrls.has(step.path) ? { ...step, isDone: true } : step));
}

/** 보통 날 1시간 — 떠올리기 10분, 본 공부 40분, 남기기 10분 */
export function getTaskBlock(kind: TaskKind, source: TaskSource): StudyBlock {
  const task = getTask(kind, source);
  const { label, detail, target, path, problems } = task;
  const main = problems ? getCodingSteps(task, 40) : [{ label: detail ?? (kind === "new" ? "코드트리에서 한 문제 풀기" : label), minutes: 40, path }];
  return {
    kind,
    title: label,
    detail,
    target,
    steps: [
      getRecallStep(source, kind),
      ...(kind === "explain" ? getInterviewSteps(source, 1, 40) : main),
      { label: "막힌 점 한 줄 메모하기", minutes: 10, path: null },
    ],
  };
}

export function getFillBlock({ kind, makeupFor }: Fill, source: TaskSource): StudyBlock {
  const task = getTask(kind, source);
  const { label, detail, target, path, problems } = task;
  const main = problems ? getCodingSteps(task, 60) : [{ label: detail ? `${label}: ${detail}` : label, minutes: 60, path }];
  return {
    kind,
    title: `${WEEKDAY_LABELS[getWeekday(makeupFor)]}요일에 못 한 것 채우기`,
    detail: null,
    target,
    steps: kind === "explain" ? getInterviewSteps(source, 1, 60) : main,
  };
}

/** 주말을 AICE에만 쓰는 기간인지 */
function isAiceFocus(dateKey: string): boolean {
  return isWeekend(dateKey) && dateKey >= AICE_FOCUS_FROM && dateKey <= AICE_EXAM;
}

/** 가벼운 날 30분. AICE만 하는 주말에는 모델링을 조금 한다 */
export function getLightBlock(dateKey: string, source: TaskSource): StudyBlock {
  return {
    kind: "light",
    title: "오늘은 가볍게 해요",
    detail: "처음 10분만 해도 돼요",
    target: null,
    steps: isAiceFocus(dateKey)
      ? [{ label: "모델링 코드 손에 익히기", minutes: 30, path: null }]
      : [getRecallStep(source, null), { label: "풀었던 코테 하나 훑어보기", minutes: 20, path: null }],
  };
}

/** 토요일에 시간을 재고 푸는 문제 앞에 붙인다 */
const CODING_TEST = "코테: ";

/** 토요일은 코테, 일요일은 CS 필기와 면접. AICE 시험 전까지 모델링을 조금씩 섞는다 */
export function getWeekendBlock(dateKey: string, source: TaskSource): StudyBlock {
  const block = (title: string, steps: [string, number, (string | null)?][]): StudyBlock => ({
    kind: "weekend",
    title,
    detail: null,
    target: null,
    steps: steps.map(([label, minutes, path = null]) => ({ label, minutes, path })),
  });
  if (isAiceFocus(dateKey)) {
    return block("AICE 준비하기", [["모델링 코드 손에 익히기", 90], ["틀린 전처리 유형 다시 보기", 30]]);
  }

  const hasAice = dateKey < AICE_EXAM;
  const aice: [string, number][] = hasAice ? [["AICE 모델링 연습하기", 30]] : [];
  // 준비한 답변은 토요일과 일요일에 두 개씩 연습한다
  const hasAnswers = Boolean(source.answers?.length);
  const practice = hasAnswers ? getInterviewSteps(source, WEEKEND_ANSWERS, ANSWER_MINUTES) : [];
  if (getWeekday(dateKey) === 6) {
    const saturday = block(hasAnswers ? "코테와 면접 연습하기" : "시간 재고 코테 풀기", [["코테 2문제 풀기", hasAice ? 90 : 120], ...aice]);
    const coding = getCodingPlan(addDaysToDateKey(dateKey, -5));
    const isCatchUp = coding?.saturday.length === 0;
    const problems = (isCatchUp ? (chunkProblems(getUnsolved(source), 90)[0] ?? []) : (coding?.saturday ?? [])).map(({ title, minutes, url }): StudyStep => ({ label: `${CODING_TEST}${title}`, minutes, path: url }));
    if (problems[0]) problems[0].guide = ["힌트를 보지 않고 시간을 재며 풀기"];
    if (coding && problems.length === 0) problems.push({ label: `${CODING_TEST}${coding.topic} 풀기`, minutes: 90, path: CODETREE_URL });
    return { ...saturday, steps: [...(coding ? problems : [saturday.steps[0]]), ...practice, ...saturday.steps.slice(1)] };
  }

  const sunday = block("CS 필기와 면접 대비하기", [["CS 필기 공부하기", 60, source.csDueCount > 0 ? "/theory/review" : "/theory"], ...aice]);
  const written: StudyStep = {
    ...sunday.steps[0],
    guide: [
      ...(source.csDueCount > 0 ? [`다시 풀 CS 오답 ${source.csDueCount}문제 풀기`] : []),
      "Claude로 만든 모의고사 한 회 풀기",
      "결과를 CS 화면에 가져와 틀린 문제 담기",
    ],
  };
  return { ...sunday, steps: [written, ...(hasAnswers ? practice : getInterviewSteps(source, hasAice ? 1 : 2)), ...sunday.steps.slice(1)] };
}

export function getTotalMinutes(steps: StudyStep[]): number {
  return steps.reduce((sum, step) => sum + step.minutes, 0);
}

/** 늦게 시작해 시간이 모자라면 마지막 순서를 빼고, 그래도 넘치면 가장 긴 순서를 줄인다 */
export function fitSteps(steps: StudyStep[], minutes: number): StudyStep[] {
  const kept = steps.length > 2 && getTotalMinutes(steps) - minutes >= 20 ? steps.slice(0, -1) : steps;
  const excess = Math.max(0, getTotalMinutes(kept) - minutes);
  const longest = kept.reduce((best, step, index) => (step.minutes > kept[best].minutes ? index : best), 0);
  return kept.map((step, index) => (index === longest ? { ...step, minutes: step.minutes - excess } : step));
}

/** 잘 시간(새벽 1시)이 지났는지. 주말은 시간을 정하지 않아 새벽이 되어도 같은 기준을 쓴다 */
export function isBedtime(dateKey: string, now: number): boolean {
  return now >= Date.parse(`${addDaysToDateKey(dateKey, 1)}T01:00:00+09:00`);
}

/** 순서 하나를 체크하거나 푼다. 모두 체크하면 공부를 마치고, 시간이 남았을 때 풀면 다시 이어서 한다 */
export function toggleStep(session: StudySession, index: number, now: number): StudySession {
  const steps = session.steps.map((step, order) => (order === index ? { ...step, isDone: !step.isDone } : step));
  if (steps.every((step) => step.isDone)) return { ...session, steps, endedAt: session.endedAt ?? Math.min(now, session.endsAt) };
  return { ...session, steps, endedAt: session.steps[index].isDone && now < session.endsAt ? null : session.endedAt };
}

/** 종류별 이름 — 어떤 문제인지 정해지기 전에 쓴다 */
export const TASK_LABELS: Record<TaskKind, string> = {
  retry: "코테 오답 풀기",
  cs: "CS 오답 풀기",
  explain: "면접 대비하기",
  new: "새 코테 풀기",
};

/** 공부 분야 — 색으로 구분해 보여준다 */
export type StudyArea = "coding" | "cs" | "interview" | "aice";

const TASK_AREAS: Record<TaskKind, StudyArea> = { retry: "coding", new: "coding", cs: "cs", explain: "interview" };

export interface DayPlanTask {
  area: StudyArea | null;
  /** 분야가 따로 없는 공부의 이름표 */
  tag?: string;
  label: string;
  /** 연습할 면접 질문 */
  detail?: string;
  /** 풀 코드트리 문제 */
  problems?: CodingProblem[];
  /** 지난 공부는 null */
  minutes: number | null;
}

export interface DayPlan {
  dateKey: string;
  status: "done" | "madeUp" | "missed" | "off" | "planned";
  isLight: boolean;
  tasks: DayPlanTask[];
  /** 언제 하는지. 지난 날은 null */
  time: string | null;
}

/** 앞으로 할 공부 시간을 분야별로 더한다. 많은 순서 */
export function getPlannedMinutes(plans: DayPlan[]): { area: StudyArea | null; minutes: number }[] {
  const sums = new Map<StudyArea | null, number>();
  plans
    .filter((plan) => plan.status === "planned")
    .flatMap((plan) => plan.tasks)
    .forEach(({ area, minutes }) => sums.set(area, (sums.get(area) ?? 0) + (minutes ?? 0)));
  return [...sums].map(([area, minutes]) => ({ area, minutes })).sort((a, b) => b.minutes - a.minutes);
}

/** "1시간 30분"처럼 읽는 길이 */
export function formatMinutes(minutes: number): string {
  const [hour, rest] = [Math.floor(minutes / 60), minutes % 60];
  return [hour > 0 && `${hour}시간`, rest > 0 && `${rest}분`].filter(Boolean).join(" ") || "0분";
}

interface WeekPlanSource {
  days: DayMap;
  studied: ReadonlySet<string>;
  filledDates: ReadonlySet<string>;
  todayKey: string;
  now: number;
  /** 이 주에 아직 안 한 공부 */
  remaining: TaskKind[];
  taskSource: TaskSource;
}

/** 주말 순서의 분야. 코테·CS·면접이 아니면 AICE 준비다 */
function getWeekendArea(label: string): StudyArea {
  if (label.startsWith("코테")) return "coding";
  if (label.startsWith("CS")) return "cs";
  return label.startsWith("면접") ? "interview" : "aice";
}

/** 한 주를 요일별로 — 지난 날은 한 공부를, 앞으로는 할 공부를 적는다 */
export function getWeekPlan(week: string[], { days, studied, filledDates, todayKey, now, remaining, taskSource }: WeekPlanSource): DayPlan[] {
  const queue = [...remaining];
  let codingIndex = week[0] === taskSource.monday ? taskSource.done.filter(isCoding).length : 0;
  const { canFill } = getWeekStatus(week, days, filledDates, todayKey);

  return week.map((dateKey): DayPlan => {
    const availability = getAvailability(dateKey, days);
    const isLight = availability === "light";
    const past = { dateKey, isLight, time: null };

    if (studied.has(dateKey)) {
      const sessions = days.get(dateKey)?.sessions ?? [];
      const tasks = sessions.map(({ kind, label }) => ({ area: kind === "weekend" || kind === "light" ? null : TASK_AREAS[kind], label, minutes: null }));
      return { ...past, status: "done", tasks };
    }
    if (filledDates.has(dateKey)) return { ...past, status: "madeUp", tasks: [] };
    if (availability === "off") return { ...past, status: "off", tasks: [] };
    if (dateKey < todayKey || (dateKey === todayKey && isBedtime(dateKey, now))) return { ...past, status: "missed", tasks: [] };

    const hours = getStudyHours(dateKey, availability, canFill);
    const time = hours ? `${formatClock(hours.startsAt)}~12시` : "편한 시간에";
    if (isLight) {
      const task: DayPlanTask = isAiceFocus(dateKey) ? { area: "aice", label: "모델링 연습하기", minutes: 30 } : { area: null, tag: "가볍게", label: "가볍게 복습하기", detail: `${taskSource.answers?.length ? "면접 답변" : "CS 오답"} 10분, 풀었던 코테 20분`, minutes: 30 };
      return { dateKey, isLight, status: "planned", tasks: [task], time };
    }
    if (!hours) {
      const { steps } = getWeekendBlock(dateKey, taskSource);
      const problems = steps.filter(({ label }) => label.startsWith(CODING_TEST)).map(({ label, minutes, path }) => ({ title: label.slice(CODING_TEST.length), minutes, url: path ?? CODETREE_URL }));
      const coding: DayPlanTask[] = problems.length > 0 ? [{ area: "coding", label: "시간 재고 풀기", problems, minutes: getTotalMinutes(steps.slice(0, problems.length)) }] : [];
      const others = steps.slice(problems.length).map(({ label, minutes }): DayPlanTask => {
        const [name, detail] = label.split(": ");
        // 다음 주 질문은 그 주가 되어야 정해진다
        const question = week[0] === taskSource.monday ? detail : "질문에 소리 내어 답하기";
        return { area: getWeekendArea(label), label: name, minutes, ...(detail && { detail: question }) };
      });
      return { dateKey, isLight, status: "planned", tasks: [...coding, ...others], time };
    }

    const kind = queue.shift() ?? "new";
    const coding = isCoding(kind) ? getCodingTask(kind, taskSource, week[0], codingIndex++) : null;
    const tasks: DayPlanTask[] = [{ area: TASK_AREAS[kind], label: coding?.label ?? TASK_LABELS[kind], minutes: 60, ...(coding?.kind === "retry" && coding.problems?.length && { detail: coding.isUnsolved ? "아직 혼자 못 푼 문제" : "막힌 문제가 없으면" }), ...(coding?.problems?.length && { problems: coding.problems }) }];
    if (canFill && isFriday(dateKey)) tasks.push({ area: null, tag: "채우기", label: "못 한 날 채우기", minutes: 60 });
    return { dateKey, isLight, status: "planned", tasks, time };
  });
}

/** 약속 체크를 띄울 주의 월요일 — 일요일 저녁 6시부터 월요일 저녁 6시까지. 그 밖에는 null */
export function getWeekToCheck(now: number): string | null {
  const shifted = new Date(now + 9 * HOUR_MS);
  const dateKey = shifted.toISOString().slice(0, 10);
  const isEvening = shifted.getUTCHours() >= 18;
  if (shifted.getUTCDay() === 0 && isEvening) return addDaysToDateKey(dateKey, 1);
  if (shifted.getUTCDay() === 1 && !isEvening) return dateKey;
  return null;
}

/** 이번 달에 공부한 날과, 시작한 공부 중 끝낼 시간을 지킨 날 */
export function getMonthReview(days: StudyDay[], studied: ReadonlySet<string>, todayKey: string) {
  const month = todayKey.slice(0, 7);
  const started = days.filter((day) => day.dateKey.startsWith(month) && day.sessions.some((session) => session.endedAt !== null));
  return {
    studiedDays: [...studied].filter((dateKey) => dateKey.startsWith(month)).length,
    startedDays: started.length,
    onTimeDays: started.filter((day) => day.sessions.every((session) => session.endedAt === null || isEndedOnTime(session))).length,
  };
}

