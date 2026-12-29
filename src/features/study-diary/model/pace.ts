import { addDaysToDateKey, parseDateKey } from "@/shared/lib/date";
import type { StudyDay, StudySession } from "@/entities/study-day/model/study-day.type";
import type { JsStudyStage } from "@/entities/js-test/model/jsTest";
import { CODING_END } from "./codingPlan";
import { CODING_START, ORIGINAL_SCHEDULE, getAvailability, getJsTitle } from "./routine";

/** 계획을 시작한 날과 JS 문법을 마치기로 한 날 */
export const PLAN_START = "2026-12-28";
const JS_PLAN_END = "2027-01-02";
/** 날마다 하기로 했던 JS 문법 점검 */
export const JS_PLAN: ReadonlyMap<string, JsStudyStage> = new Map([
  ["2026-12-28", "test"],
  ["2026-12-29", "note"],
  ["2026-12-30", "note"],
  ["2026-12-31", "note"],
  ["2027-01-01", "note"],
  [JS_PLAN_END, "retest"],
]);

/** 실제 속도를 말할 만큼 날이 쌓였는지 */
const MIN_DAYS_FOR_RATE = 5;

export const formatDay = (dateKey: string) => {
  const { month, day } = parseDateKey(dateKey);
  return `${month}월 ${day}일`;
};

export const getDaysBetween = (from: string, to: string) => Math.round((Date.parse(to) - Date.parse(from)) / 86_400_000);

type DayMap = ReadonlyMap<string, StudyDay>;

/** 지난 날에 하기로 했던 공부. 계획에 적힌 JS 문법이 먼저다 */
export function getPlannedStudy(dateKey: string, fallback: Pick<StudySession, "kind" | "label">): Pick<StudySession, "kind" | "label"> {
  const stage = JS_PLAN.get(dateKey);
  return stage ? { kind: "light", label: getJsTitle(stage) } : fallback;
}

/** 이만큼의 최근 날로 속도를 본다. 한 번 밀린 주가 오래 남지 않게 한다 */
const RECENT_DAYS = 14;

/** 최근 2주 동안 하기로 한 날과 실제로 한 날. 오늘은 마쳤을 때만 센다 */
export function getAttendance(days: DayMap, filledDates: ReadonlySet<string>, todayKey: string): { planned: number; done: number } {
  let [planned, done] = [0, 0];
  const from = [PLAN_START, addDaysToDateKey(todayKey, 1 - RECENT_DAYS)].sort().at(-1)!;
  for (let dateKey = from; dateKey <= todayKey; dateKey = addDaysToDateKey(dateKey, 1)) {
    const isDone = filledDates.has(dateKey);
    if (!isDone && (dateKey === todayKey || getAvailability(dateKey, days) === "off")) continue;
    planned += 1;
    done += Number(isDone);
  }
  return { planned, done };
}

export interface PacePhase {
  id: "js" | "coding";
  label: string;
  /** [첫날, 끝나는 날] */
  planned: [string, string];
  expected: [string, string];
  isDone: boolean;
}

export type PaceStatus = "onTrack" | "ahead" | "behind" | "done";

export interface Pace {
  status: PaceStatus;
  title: string;
  phases: PacePhase[];
  /** 지금부터 계획대로 하면 코드트리가 끝나는 날. 다 했으면 null */
  finishOn: string | null;
  /** 목표보다 며칠 늦는지. 빠르면 음수 */
  lateDays: number;
  attendance: { planned: number; done: number };
  /** 최근에 한 비율로만 하면 끝나는 날. 날이 덜 쌓였거나 빠짐없이 했으면 null */
  realisticOn: string | null;
}

interface PaceSource {
  todayKey: string;
  js: { isDone: boolean; startedOn?: string; lastOn?: string; expectedEnd?: string };
  coding: { startOn?: string; finishOn: string | null; lastOn?: string; lead: number };
  attendance: { planned: number; done: number };
}

function getStatus({ js, coding }: PaceSource, jsEnd: string): Pick<Pace, "status" | "title"> {
  if (coding.finishOn === null) return { status: "done", title: "계획한 문제를 다 풀었어요!" };
  if (!js.isDone) {
    if (jsEnd > JS_PLAN_END) return { status: "behind", title: `JS 문법이 ${formatDay(jsEnd)}로 밀렸어요` };
    return jsEnd < JS_PLAN_END ? { status: "ahead", title: "계획보다 빨라요" } : { status: "onTrack", title: "계획대로 가고 있어요" };
  }
  if (coding.lead < 0) return { status: "behind", title: `코드트리가 ${-coding.lead}문제 밀렸어요` };
  return coding.lead > 0 ? { status: "ahead", title: `코드트리가 ${coding.lead}문제 앞서 있어요` } : { status: "onTrack", title: "계획대로 가고 있어요" };
}

/** 처음 계획과 지금 예상을 견준다 */
export function getPace(source: PaceSource): Pace {
  const { todayKey, js, coding, attendance } = source;
  const jsEnd = (js.isDone ? js.lastOn : js.expectedEnd) ?? JS_PLAN_END;
  const jsStart = js.startedOn && js.startedOn < PLAN_START ? js.startedOn : PLAN_START;
  const codingStart = coding.startOn ?? CODING_START;
  const codingEnd = coding.finishOn ?? coding.lastOn ?? todayKey;
  const { planned, done } = attendance;
  const rate = planned > 0 ? done / planned : 1;
  const hasRate = planned >= MIN_DAYS_FOR_RATE && done > 0 && done < planned && coding.finishOn !== null;

  return {
    ...getStatus(source, jsEnd),
    phases: [
      { id: "js", label: "JS 문법", planned: [PLAN_START, JS_PLAN_END], expected: [jsStart, jsEnd], isDone: js.isDone },
      { id: "coding", label: "코드트리", planned: [CODING_START, ORIGINAL_SCHEDULE.finishOn!], expected: [codingStart, codingEnd], isDone: coding.finishOn === null },
    ],
    finishOn: coding.finishOn,
    lateDays: getDaysBetween(CODING_END, codingEnd),
    attendance,
    realisticOn: hasRate ? addDaysToDateKey(todayKey, Math.ceil(getDaysBetween(todayKey, coding.finishOn!) / rate)) : null,
  };
}

export interface PacePoint {
  dateKey: string;
  plan: number;
  /** 오늘까지만 있다 */
  actual: number | null;
  /** 오늘부터 끝나는 날까지 */
  forecast: number | null;
}

/** 날마다 코드트리를 몇 문제까지 했는지 — 처음 계획, 실제, 이대로 갈 때 */
export function getPacePoints({ todayKey, progressDates, byDate }: { todayKey: string; progressDates: string[]; byDate: ReadonlyMap<string, unknown[]> }): PacePoint[] {
  const first = [CODING_START, ...progressDates].sort()[0];
  const lastForecast = [...byDate.keys()].sort().at(-1) ?? todayKey;
  const last = [ORIGINAL_SCHEDULE.finishOn!, CODING_END, lastForecast].sort().at(-1)!;
  const sumUntil = (source: ReadonlyMap<string, unknown[]>, dateKey: string) => [...source].reduce((sum, [each, items]) => sum + (each <= dateKey ? items.length : 0), 0);
  const doneCount = progressDates.filter((dateKey) => dateKey <= todayKey).length;

  return Array.from({ length: getDaysBetween(first, last) + 1 }, (_, index) => {
    const dateKey = addDaysToDateKey(first, index);
    return {
      dateKey,
      plan: sumUntil(ORIGINAL_SCHEDULE.byDate, dateKey),
      actual: dateKey <= todayKey ? progressDates.filter((each) => each <= dateKey).length : null,
      forecast: dateKey >= todayKey && dateKey <= lastForecast ? doneCount + sumUntil(byDate, dateKey) : null,
    };
  });
}
