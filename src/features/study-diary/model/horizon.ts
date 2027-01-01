import { addDaysToDateKey, getWeek, getWeekday } from "@/shared/lib/date";
import type { InterviewAnswer } from "@/entities/interview-answer/model/interview-answer.type";
import { getJsStage, getNoteDays } from "@/entities/js-test/model/jsTest";
import type { JsTest } from "@/entities/js-test/model/js-test.type";
import { CODING_END, PLANNED_PROBLEMS } from "./codingPlan";
import type { DailyProgress } from "./dailyProgress";
import { JS_PLAN, PLAN_START, formatDay, getDaysBetween } from "./pace";
import type { Pace } from "./pace";
import { AICE_EXAM, AICE_FOCUS_FROM, CODING_START, ORIGINAL_SCHEDULE } from "./routine";
import type { WeekProgressItem } from "./weekProgress";

/** 장기 목표까지 거치는 단계 */
export const MILESTONES = [
  { id: "apply", label: "지원 시작", dateKey: addDaysToDateKey(CODING_END, 1) },
  { id: "aice", label: "AICE 시험", dateKey: AICE_EXAM },
  { id: "offer", label: "합격", dateKey: "2027-06-30" },
] as const;

const GOAL_END = MILESTONES[MILESTONES.length - 1].dateKey;

export type Milestone = (typeof MILESTONES)[number];

export interface Climb {
  /** 지금 오르는 단계. 다 끝냈으면 마지막 단계 */
  index: number;
  milestone: Milestone;
  isAllDone: boolean;
  /** 이 단계에서 실제로 해낸 만큼 (%) */
  percent: number;
  /** 계획대로라면 오늘까지 해 둘 만큼 (%) */
  target: number;
  /** 오늘 늘어난 만큼 (%) */
  todayGain: number;
  daysLeft: number;
}

interface ClimbSource {
  todayKey: string;
  progress: DailyProgress;
  doneIds: string[];
  /** 공부한 날 */
  studied: ReadonlySet<string>;
}

/**
 * 지금 오르는 단계와 얼마나 올라왔는지. 날짜가 지났다고 올라가지 않고 한 만큼만 오른다.
 * 지원 준비는 전체 진도로, 그 뒤에는 따로 재는 진도가 없어 공부한 날로 센다
 */
export function getClimb({ todayKey, progress, doneIds, studied }: ClimbSource): Climb {
  const found = MILESTONES.findIndex(({ id }) => !doneIds.includes(id));
  const isAllDone = found < 0;
  const index = isAllDone ? MILESTONES.length - 1 : found;
  const milestone = MILESTONES[index];
  const base = { index, milestone, isAllDone, daysLeft: getDaysBetween(todayKey, milestone.dateKey) };
  if (isAllDone) return { ...base, percent: 100, target: 100, todayGain: 0 };
  if (index === 0) return { ...base, percent: progress.percent, target: progress.targetPercent, todayGain: progress.week.find(({ dateKey }) => dateKey === todayKey)?.gain ?? 0 };

  const from = MILESTONES[index - 1].dateKey;
  const total = getDaysBetween(from, milestone.dateKey);
  const toPercent = (days: number) => Math.min(100, (Math.max(0, days) / total) * 100);
  return {
    ...base,
    percent: toPercent([...studied].filter((dateKey) => dateKey >= from && dateKey <= todayKey).length),
    target: toPercent(getDaysBetween(from, todayKey) + 1),
    todayGain: studied.has(todayKey) && todayKey >= from ? toPercent(1) : 0,
  };
}

export type HorizonStatus = "onTrack" | "ahead" | "behind" | "done";

export interface Horizon {
  id: "short" | "mid" | "long";
  label: string;
  title: string;
  period: string;
  /** 지금까지 한 만큼 (%) */
  percent: number;
  /** 계획대로라면 오늘까지 해 둘 만큼 (%) */
  target: number;
  status: HorizonStatus;
  note: string;
}

const getAverage = (numbers: number[]) => (numbers.length > 0 ? numbers.reduce((sum, number) => sum + number, 0) / numbers.length : 0);

function getShort(items: WeekProgressItem[], yesterdayItems: WeekProgressItem[], todayKey: string): Horizon {
  const week = getWeek(todayKey);
  const percent = getAverage(items.map(({ done, total }) => Math.min(1, done / total) * 100));
  const target = getAverage(items.map((item) => (item.target / item.total) * 100));
  // 오늘 것은 아직 할 시간이 있어, 어제까지 할 것을 못 했을 때만 밀린 것으로 본다
  const late = items.flatMap(({ label, done, unit }) => {
    const count = (yesterdayItems.find((item) => item.label === label)?.target ?? 0) - done;
    return count > 0 ? [`${label} ${count}${unit}`] : [];
  });
  const isAllDone = items.length > 0 && items.every(({ done, total }) => done >= total);
  const isTodayDone = items.every((item) => item.done >= item.target);
  const base = { id: "short" as const, label: "단기", title: "이번 주", period: `${formatDay(week[0])} ~ ${formatDay(week[6])}`, percent, target };
  if (isAllDone) return { ...base, status: "done", note: "이번 주 학습을 완료했어요" };
  if (late.length > 0) return { ...base, status: "behind", note: `${late[0]}가 밀렸어요` };
  if (isTodayDone) return { ...base, status: percent > target + 0.5 ? "ahead" : "onTrack", note: "오늘 학습까지 완료했어요" };
  return { ...base, status: "onTrack", note: "오늘 것만 하면 돼요" };
}

function getMid(pace: Pace, progress: DailyProgress, core: WeekProgressItem | null, coreLate: number): Horizon {
  const base = { id: "mid" as const, label: "중기", title: "지원 준비", period: `${formatDay(ORIGINAL_SCHEDULE.finishOn!)}까지`, percent: progress.percent, target: progress.targetPercent };
  if (pace.status === "behind") return { ...base, status: "behind", note: pace.title };
  if (core && coreLate > 0) return { ...base, status: "behind", note: `면접 핵심 질문이 ${coreLate}개 밀렸어요` };
  return { ...base, status: pace.status, note: pace.finishOn ? `코드트리가 ${formatDay(pace.finishOn)}에 끝나요` : pace.title };
}

function getLong(todayKey: string, doneIds: string[], isMidLate: boolean): Horizon {
  const rest = MILESTONES.filter(({ id }) => !doneIds.includes(id));
  const toPercent = (count: number) => (count / MILESTONES.length) * 100;
  const base = {
    id: "long" as const,
    label: "장기",
    title: "상반기 합격",
    period: `${formatDay(GOAL_END)}까지`,
    percent: toPercent(MILESTONES.length - rest.length),
    target: toPercent(MILESTONES.filter(({ dateKey }) => dateKey < todayKey).length),
  };
  if (rest.length === 0) return { ...base, status: "done", note: "목표를 이뤘어요!" };
  const [next] = rest;
  const days = getDaysBetween(todayKey, next.dateKey);
  if (days < 0) return { ...base, status: "behind", note: `${next.label}이 ${-days}일 지났어요` };
  if (isMidLate) return { ...base, status: "behind", note: "중기 계획부터 따라잡아요" };
  return { ...base, status: "onTrack", note: days === 0 ? `오늘 ${next.label}` : `${next.label}까지 ${days}일` };
}

type CoreAnswer = Pick<InterviewAnswer, "isCore" | "isPerCompany" | "practicedOn">;

/** 회사가 달라도 바뀌지 않는 핵심 질문. 주말마다 네 개씩 한다 */
export function getCoreProgress(answers: CoreAnswer[], todayKey: string): WeekProgressItem | null {
  const core = answers.filter(({ isCore, isPerCompany }) => isCore && !isPerCompany);
  if (core.length === 0) return null;
  const weeks = Math.max(0, Math.floor(getDaysBetween(PLAN_START, todayKey) / 7));
  const weekend = { 6: 2, 0: 4 }[getWeekday(todayKey) as 0 | 6] ?? 0;
  return {
    label: "면접 핵심",
    area: "interview",
    unit: "개",
    done: core.filter(({ practicedOn }) => practicedOn !== null).length,
    total: core.length,
    target: todayKey < PLAN_START ? 0 : Math.min(core.length, weeks * 4 + weekend),
  };
}

interface HorizonSource {
  todayKey: string;
  weekItems: WeekProgressItem[];
  /** 어제를 오늘로 보고 셈한 이번 주 진도 */
  yesterdayItems: WeekProgressItem[];
  pace: Pace;
  progress: DailyProgress;
  answers: CoreAnswer[];
  doneIds: string[];
}

/** 단기, 중기, 장기 목표를 향해 계획대로 가고 있는지 */
export function getHorizons({ todayKey, weekItems, yesterdayItems, pace, progress, answers, doneIds }: HorizonSource): Horizon[] {
  const core = getCoreProgress(answers, todayKey);
  const coreLate = (getCoreProgress(answers, addDaysToDateKey(todayKey, -1))?.target ?? 0) - (core?.done ?? 0);
  const mid = getMid(pace, progress, core, coreLate);
  return [getShort(weekItems, yesterdayItems, todayKey), mid, getLong(todayKey, doneIds, mid.status === "behind")];
}

export interface MidItem extends WeekProgressItem {
  /** 숫자 대신 가운데에 보일 글자 */
  center?: string;
  note: string;
}

interface MidItemSource {
  todayKey: string;
  /** JS 문법에서 외운 수. 진단 전이면 null */
  js: { done: number; total: number; isFinished: boolean } | null;
  jsTarget: number;
  coding: { done: number; total: number; target: number };
  answers: CoreAnswer[];
}

/** 지원을 시작하기 전까지 채울 것 */
export function getMidItems({ todayKey, js, jsTarget, coding, answers }: MidItemSource): MidItem[] {
  const core = getCoreProgress(answers, todayKey);
  const getNote = ({ done, total, target, unit }: WeekProgressItem) => (done >= total ? "완료!" : done >= target ? "계획대로" : `${target - done}${unit} 더`);
  const withNote = (item: WeekProgressItem): MidItem => ({ ...item, note: getNote(item) });
  const aiceDays = getDaysBetween(todayKey, AICE_EXAM);

  return [
    ...(js ? [{ ...withNote({ label: "JS 문법", area: "coding", unit: "개", done: js.done, total: js.total, target: jsTarget }), ...(js.done >= js.total && !js.isFinished && { note: "재시험 남음" }) }] : []),
    { ...withNote({ label: "코드트리", area: "coding", unit: "문제", ...coding }), ...(todayKey < CODING_START && coding.done === 0 && { note: `${formatDay(CODING_START)}부터` }) },
    ...(core ? [{ ...withNote(core), ...(core.done === 0 && core.target === 0 && { note: "주말부터" }) }] : []),
    ...(aiceDays >= 0
      ? [{ label: "AICE 시험", area: "aice" as const, unit: "개" as const, done: 0, total: 1, target: 0, center: aiceDays === 0 ? "오늘" : `D-${aiceDays}`, note: todayKey < AICE_FOCUS_FROM ? `${formatDay(AICE_FOCUS_FROM)}부터` : "주말마다 준비" }]
      : []),
  ];
}

/** JS 문법에서 외운 수와 오늘까지 외울 수. 약점이 없으면 null */
export function getJsCount(jsTest: JsTest | null, todayKey: string): Pick<MidItemSource, "js" | "jsTarget"> {
  if (!jsTest?.test.isFinished) return { js: null, jsTarget: 0 };
  const groups = getNoteDays(jsTest);
  const ids = groups.flat();
  const isFinished = getJsStage(jsTest) === "done";
  if (ids.length === 0) return { js: null, jsTarget: 0 };
  const days = [...JS_PLAN].filter(([dateKey, stage]) => stage === "note" && dateKey <= todayKey).length;
  return {
    js: { done: isFinished ? ids.length : ids.filter((id) => jsTest.passedNotes.includes(id)).length, total: ids.length, isFinished },
    jsTarget: groups.slice(0, days).flat().length,
  };
}

/** 코드트리에서 푼 수와 처음 계획으로 오늘까지 풀 수 */
export function getCodingCount(solved: { url: string }[], skippedUrls: ReadonlySet<string>, todayKey: string): MidItemSource["coding"] {
  const urls = new Set(solved.map(({ url }) => url));
  const total = PLANNED_PROBLEMS.filter(({ url }) => urls.has(url) || !skippedUrls.has(url)).length;
  const planned = [...ORIGINAL_SCHEDULE.byDate].filter(([dateKey]) => dateKey <= todayKey).flatMap(([, problems]) => problems);
  return { done: urls.size, total, target: Math.min(total, planned.filter(({ url }) => urls.has(url) || !skippedUrls.has(url)).length) };
}
