import { addDaysToDateKey, getWeekday } from "@/shared/lib/date";
import type { PracticeQuestion } from "@/entities/company/model/interview";
import type { WrongNote } from "@/entities/wrong-note/model/wrong-note.type";
import type { DayAvailability, StudyDay, StudySession, TaskKind } from "@/entities/study-day/model/study-day.type";

const MINUTE_MS = 60 * 1000;
const HOUR_MS = 60 * MINUTE_MS;
/** 늦게 시작해도 이만큼은 한다 */
const MIN_SESSION_MS = 30 * MINUTE_MS;
const LATE_MS = 30 * MINUTE_MS;
/** 마치기를 조금 늦게 눌러도 끝낼 시간을 지킨 것으로 본다 */
const END_GRACE_MS = 10 * MINUTE_MS;

const WEEKDAY_GOAL = 4;
export const WEEKEND_GOAL = 2;
export const DEFAULT_PLAN: TaskKind[] = ["retry", "cs", "explain", "new"];

type DayMap = ReadonlyMap<string, StudyDay>;

export function isWeekend(dateKey: string): boolean {
  return getWeekday(dateKey) % 6 === 0;
}

/** 고르지 않은 날은 평소대로, 스터디가 있는 수요일은 늦게 시작 */
export function getAvailability(dateKey: string, days: DayMap): DayAvailability {
  return days.get(dateKey)?.availability ?? (getWeekday(dateKey) === 3 ? "late" : "ok");
}

/** 평일의 시작·종료 시각 — 밤 11시부터 1시간, 금요일은 2시간. 주말은 자유라 null */
export function getStudyHours(dateKey: string, availability: DayAvailability): { startsAt: number; endsAt: number } | null {
  if (isWeekend(dateKey)) return null;
  const startsAt = Date.parse(`${dateKey}T23:00:00+09:00`) + (availability === "late" ? LATE_MS : 0);
  return { startsAt, endsAt: startsAt + (getWeekday(dateKey) === 5 ? 2 : 1) * HOUR_MS };
}

/** 지금 시작하면 끝낼 시각. 정한 종료 시각을 넘기지 않되, 너무 늦었으면 30분만 한다 */
export function getSessionEnd(dateKey: string, availability: DayAvailability, now: number): number {
  const hours = getStudyHours(dateKey, availability);
  if (!hours) return now + 2 * HOUR_MS;
  return Math.max(now + MIN_SESSION_MS, Math.min(hours.endsAt, now + (hours.endsAt - hours.startsAt)));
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

export interface WeekStatus {
  /** 이번 주 평일 목표. 어려운 날이 이틀 이상이면 가능한 날 수로 낮아진다 */
  goal: number;
  filled: number;
  /** 아직 공부할 수 있는 평일 (오늘 포함) */
  remaining: number;
  /** 더 쉴 수 있는 날. 음수면 목표를 다 채울 수 없다 */
  restLeft: number;
  weekendFilled: number;
}

export function getWeekStatus(week: string[], days: DayMap, studied: ReadonlySet<string>, todayKey: string): WeekStatus {
  const weekdays = week.slice(0, 5);
  const isOpen = (dateKey: string) => studied.has(dateKey) || getAvailability(dateKey, days) !== "off";

  const goal = Math.min(WEEKDAY_GOAL, weekdays.filter(isOpen).length);
  const filled = weekdays.filter((dateKey) => studied.has(dateKey)).length;
  const remaining = weekdays.filter(
    (dateKey) => dateKey >= todayKey && isOpen(dateKey) && !studied.has(dateKey) && !days.get(dateKey)?.isRested,
  ).length;

  return {
    goal,
    filled,
    remaining,
    restLeft: remaining - Math.max(0, goal - filled),
    weekendFilled: week.slice(5).filter((dateKey) => studied.has(dateKey)).length,
  };
}

/** 놓친 날을 탓하지 않고 지금부터 할 수 있는 만큼을 알려 준다 */
export function getWeekMessage({ goal, filled, remaining, restLeft }: WeekStatus): string {
  if (goal === 0) return "이번 주 평일은 쉬어 가요";
  if (filled >= goal) return remaining > 0 ? "이번 주는 다 채웠어요. 이제 쉬어도 돼요" : "이번 주 평일을 다 채웠어요";
  if (remaining === 0) return filled > 0 ? `이번 주 평일에 ${filled}일 공부했어요` : "월요일에 새로 시작해요";
  if (restLeft < 0) return `이번 주는 ${filled + remaining}일까지 채울 수 있어요`;
  if (restLeft === 0) return `앞으로 ${remaining}일 하면 ${goal}일을 채워요`;
  return `이번 주에 ${restLeft}일 더 쉴 수 있어요`;
}

/** 그 주에 할 공부. 따로 고르지 않은 주는 가장 최근에 고른 구성을 잇는다 */
export function getPlan(monday: string, days: StudyDay[]): TaskKind[] {
  const latest = days.filter((day) => day.plan && day.dateKey <= monday).sort((a, b) => b.dateKey.localeCompare(a.dateKey))[0];
  return latest?.plan ?? DEFAULT_PLAN;
}

/** 이번 주 평일에 끝낸 공부. 시작을 누르지 않고 한 코테와 CS 복습도 하나씩 친다 */
export function getDoneKinds(week: string[], days: DayMap, solveDates: ReadonlySet<string>, now: number): TaskKind[] {
  return week.slice(0, 5).flatMap((dateKey) => {
    const day = days.get(dateKey);
    const sessions = day?.sessions ?? [];
    if (sessions.length > 0) {
      return sessions.filter((session) => isSessionDone(session, now)).flatMap(({ kind }) => (kind === "weekend" ? [] : [kind]));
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
  kind: StudySession["kind"];
  label: string;
  /** 구체적으로 무엇을 할지. 없으면 null */
  detail: string | null;
  target: string | null;
  path: string | null;
}

interface TaskSource {
  plan: TaskKind[];
  /** 이번 주에 끝낸 공부 — 같은 종류를 두 번 할 때 다음 것을 준다 */
  done: TaskKind[];
  retryNotes: WrongNote[];
  /** 오늘 다시 풀 CS 오답 수 */
  csDueCount: number;
  /** 면접에서 대답 못 해 다시 연습할 질문 */
  questions: PracticeQuestion[];
  /** 약한 주제 순 */
  topics: string[];
  days: StudyDay[];
  monday: string;
}

/** 공부 종류를 이번 주에 실제로 풀 문제·개념과 잇는다 */
export function getTask(kind: Task["kind"], source: TaskSource): Task {
  const { plan, done, retryNotes, csDueCount, questions, topics, days, monday } = source;
  const newProblem: Task = { kind, label: "새 코테 풀기", detail: null, target: null, path: null };
  const count = (kinds: TaskKind[], target: TaskKind) => kinds.filter((item) => item === target).length;

  const getRetry = (index: number, note = retryNotes[index]): Task =>
    note
      ? { kind, label: "틀린 코테 다시 풀기", detail: note.title, target: note.id ?? null, path: `/wrong-notes/${note.id}` }
      : { ...newProblem, detail: "다시 풀 오답이 없어요" };

  if (kind === "weekend") return { ...newProblem, label: "시간 재고 2문제 풀기", detail: "틀린 문제는 오답노트에 남겨 두세요" };
  if (kind === "retry") return getRetry(count(done, "retry"));
  if (kind === "cs") {
    // 오늘 풀 CS 오답이 없으면, 다시 풀기로 잡아 둔 것 다음 코테 오답을 준다
    if (csDueCount === 0) return getRetry(Math.max(count(plan, "retry"), count(done, "retry")));
    return { kind, label: "CS 오답 풀기", detail: `${csDueCount}문제가 기다리고 있어요`, target: null, path: "/theory/review" };
  }
  if (kind === "explain") {
    // 지난 2주 동안 연습한 질문·개념은 뒤로 미룬다
    const since = addDaysToDateKey(monday, -14);
    const explained = new Set(
      days.filter((day) => day.dateKey >= since && day.dateKey < monday).flatMap((day) => day.sessions.map((session) => session.target)),
    );
    const candidates: Task[] = [
      ...questions
        .filter((item) => !explained.has(item.id))
        .map((item) => ({
          kind,
          label: "면접 질문에 1분 동안 답하기",
          detail: `${item.question} (${item.companyName})`,
          target: item.id,
          path: `/companies/research/${item.companyId}`,
        })),
      ...[...topics.filter((name) => !explained.has(name)), ...topics.filter((name) => explained.has(name))].map((name) => ({
        kind,
        label: "개념 하나를 1분 동안 설명하기",
        detail: name,
        target: name,
        path: "/theory",
      })),
    ];
    return candidates[count(done, "explain")] ?? candidates[0] ?? { ...newProblem, label: "개념 하나를 1분 동안 설명하기" };
  }
  return newProblem;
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

