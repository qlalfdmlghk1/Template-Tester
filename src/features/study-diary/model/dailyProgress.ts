import { getNoteDays, getWeakIds } from "@/entities/js-test/model/jsTest";
import type { JsTest } from "@/entities/js-test/model/js-test.type";
import type { PlannedProblem } from "./codingPlan";
import { JS_PLAN, PLAN_START } from "./pace";
import { ORIGINAL_SCHEDULE } from "./routine";

/** 전체 진도에서 JS 문법이 차지하는 시간 (분). 하루에 한 시간씩 엿새 */
const JS_MINUTES = { test: 60, note: 240, retest: 60 };
const JS_TOTAL = JS_MINUTES.test + JS_MINUTES.note + JS_MINUTES.retest;
const JS_DAY_MINUTES = 60;
const NOTE_DAYS = [...JS_PLAN].filter(([, stage]) => stage === "note").map(([dateKey]) => dateKey);

interface Gain {
  dateKey: string;
  minutes: number;
}

export interface DayGain {
  dateKey: string;
  /** 그날 늘어난 진도 (%) */
  gain: number;
  /** 계획대로라면 늘어날 진도 (%) */
  target: number;
}

export interface DailyProgress {
  /** 전체에서 지금까지 한 만큼 (%) */
  percent: number;
  /** 계획대로라면 오늘까지 해 둘 만큼 (%) */
  targetPercent: number;
  /** JS 문법을 며칠 치 했는지. 하루는 한 시간이다 */
  js: { done: number; total: number };
  /** 코드트리를 몇 문제 풀었는지 */
  coding: { done: number; total: number };
  week: DayGain[];
  /** 처음 계획에서 할 것이 있는 날마다, 그날까지 해 둘 만큼 (%) */
  plan: { dateKey: string; total: number }[];
}

interface DailyProgressSource {
  week: string[];
  todayKey: string;
  jsTest: JsTest | null;
  /** 코드트리 문제마다 처음 푼 날 */
  solved: { url: string; dateKey: string }[];
  /** 빼지 않은 문제. 이미 푼 것도 들어 있다 */
  problems: Pick<PlannedProblem, "url" | "minutes">[];
}

/** JS 문법을 언제 얼마나 했는지 */
function getJsGains(jsTest: JsTest | null): Gain[] {
  if (!jsTest) return [];
  const getLogDay = (stage: "test" | "retest") => jsTest.log?.filter((entry) => entry.stage === stage).at(-1)?.dateKey;
  // 다 마친 뒤 새로 진단해도 진도가 줄지 않는다
  const finishedOn = getLogDay("retest");
  if (finishedOn && !jsTest.isCompleted) return [{ dateKey: finishedOn, minutes: JS_TOTAL }];
  if (!jsTest.test.isFinished) return [];

  // 시험지 결과를 가져왔으면 푼 날이 남지 않아 계획한 날로 둔다
  const testedOn = getLogDay("test") ?? PLAN_START;
  const weak = getWeakIds(jsTest);
  const { retest } = jsTest;
  return [
    { dateKey: testedOn, minutes: JS_MINUTES.test + (weak.length === 0 ? JS_MINUTES.note : 0) },
    ...weak.filter((id) => jsTest.passedNotes.includes(id)).map((id) => ({ dateKey: jsTest.passedOn?.[id] ?? NOTE_DAYS[0], minutes: JS_MINUTES.note / weak.length })),
    ...(retest?.isFinished
      ? [{ dateKey: finishedOn ?? testedOn, minutes: JS_MINUTES.retest }]
      : (retest?.ids ?? []).filter((id) => retest!.results[id]).map((id) => ({ dateKey: jsTest.stats[id].seenOn, minutes: JS_MINUTES.retest / retest!.ids.length }))),
  ];
}

const sum = (gains: { minutes: number }[]) => gains.reduce((total, { minutes }) => total + minutes, 0);

/** 전체 진도와 이번 주에 날마다 늘어난 만큼. 걸리는 시간으로 견줘, 오래 걸리는 문제를 풀면 더 많이 는다 */
export function getDailyProgress({ week, todayKey, jsTest, solved, problems }: DailyProgressSource): DailyProgress {
  const minutesByUrl = new Map(problems.map(({ url, minutes }) => [url, minutes]));
  const jsGains = getJsGains(jsTest);
  const gains = [...jsGains, ...solved.map(({ url, dateKey }) => ({ dateKey, minutes: minutesByUrl.get(url) ?? 0 }))];
  const total = JS_TOTAL + sum(problems);
  const toPercent = (minutes: number) => (minutes / total) * 100;
  // 진단을 마쳤으면 그날 외울 개수만큼, 아직이면 똑같이 나눠 어림한다
  const groups = jsTest?.test.isFinished ? getNoteDays(jsTest) : [];
  const weakCount = groups.flat().length;
  const getJsTarget = (dateKey: string) => {
    const stage = JS_PLAN.get(dateKey);
    if (!stage) return 0;
    if (stage !== "note") return JS_MINUTES[stage];
    const share = weakCount > 0 ? (groups[NOTE_DAYS.indexOf(dateKey)]?.length ?? 0) / weakCount : 1 / NOTE_DAYS.length;
    return JS_MINUTES.note * share;
  };
  const getTarget = (dateKey: string) => getJsTarget(dateKey) + sum(ORIGINAL_SCHEDULE.byDate.get(dateKey) ?? []);
  let planned = 0;
  const plan = [...new Set([...JS_PLAN.keys(), ...ORIGINAL_SCHEDULE.byDate.keys()])]
    .sort()
    .filter((dateKey) => getTarget(dateKey) > 0)
    .map((dateKey) => ({ dateKey, total: Math.min(100, toPercent((planned += getTarget(dateKey)))) }));
  return {
    percent: Math.min(100, toPercent(sum(gains))),
    targetPercent: plan.filter(({ dateKey }) => dateKey <= todayKey).at(-1)?.total ?? 0,
    js: { done: sum(jsGains) / JS_DAY_MINUTES, total: JS_TOTAL / JS_DAY_MINUTES },
    coding: { done: new Set(solved.map(({ url }) => url).filter((url) => minutesByUrl.has(url))).size, total: problems.length },
    plan,
    week: week.map((dateKey) => ({ dateKey, gain: toPercent(sum(gains.filter((gain) => gain.dateKey === dateKey))), target: toPercent(getTarget(dateKey)) })),
  };
}

/** 6.25 → "6.3", 6 → "6" */
export const formatPercent = (percent: number) => String(Math.round(percent * 10) / 10);
