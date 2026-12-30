import { addDaysToDateKey, getWeek } from "@/shared/lib/date";
import { CODING_END } from "./codingPlan";
import type { Pace } from "./pace";
import type { DailyProgress } from "./dailyProgress";
import { JS_PLAN, PLAN_START, formatDay, getDaysBetween } from "./pace";
import { ORIGINAL_SCHEDULE } from "./routine";

/** 며칠만 보고 너무 좋거나 나쁘게 내다보지 않는다 */
const [MIN_RATE, MAX_RATE] = [0.5, 1.5];

export interface OutlookRow {
  label: string;
  /** 원래 계획에서 그때까지 할 것 */
  plan: string;
  /** 지금 페이스면 그때까지 할 것 */
  pace: string;
}

export interface Outlook {
  /** 앞선 날 수. 밀렸으면 음수 */
  leadDays: number;
  planEnd: string;
  /** 지금 페이스로 계속하면 끝나는 날 */
  finishOn: string;
  rows: OutlookRow[];
  /** 하루치를 더 하면 끝나는 날. 더 빨라질 때만 있다 */
  boostOn: string | null;
}

/** 원래 계획에서 그날까지 하기로 한 곳. "JS 문법 3일차", "코드트리 12문제" */
function getPlanLabel(dateKey: string): string {
  const count = [...ORIGINAL_SCHEDULE.byDate].reduce((sum, [each, problems]) => sum + (each <= dateKey ? problems.length : 0), 0);
  if (count > 0) return `코드트리 ${count}문제`;
  const stages = [...JS_PLAN].filter(([each]) => each <= dateKey).map(([, stage]) => stage);
  const noteDays = stages.filter((stage) => stage === "note").length;
  if (stages.includes("retest")) return "JS 재시험";
  return noteDays > 0 ? `JS 문법 ${noteDays}일차` : "JS 진단";
}

/**
 * 원래 계획의 어디까지 왔는지를 날로 바꿔, 지금 페이스로 가면 언제 어디까지 할 수 있는지 셈한다.
 * 오늘 몫을 아직 안 했다고 느린 것으로 보지는 않는다. 시작 전이거나 다 했으면 null
 */
export function getOutlook({ todayKey, percent, plan }: { todayKey: string } & Pick<DailyProgress, "percent" | "plan">, boost = true): Outlook | null {
  if (todayKey < PLAN_START || percent <= 0 || percent >= 100) return null;
  const isReached = (target: number) => percent >= target - 0.01;
  const planEnd = (plan.find(({ total }) => total >= 99.99) ?? plan.at(-1)!).dateKey;
  const next = plan.find(({ total }) => !isReached(total));
  if (!next) return null;

  // 쉬는 날에는 할 것이 없으니, 다음에 할 날 바로 앞까지 온 것으로 본다
  const reached = getDaysBetween(PLAN_START, next.dateKey);
  const isTodayDone = next.dateKey > todayKey;
  const elapsed = getDaysBetween(PLAN_START, todayKey) + Number(isTodayDone);
  const rate = elapsed > 0 ? Math.min(MAX_RATE, Math.max(MIN_RATE, reached / elapsed)) : 1;
  const base = isTodayDone ? todayKey : addDaysToDateKey(todayKey, -1);
  const length = getDaysBetween(PLAN_START, planEnd) + 1;
  const finishOn = addDaysToDateKey(base, Math.ceil((length - reached) / rate));

  const countDays = (from: string, to: string) => plan.filter(({ dateKey }) => dateKey > from && dateKey < to).length;
  const leadDays = isTodayDone ? countDays(todayKey, next.dateKey) : 0 - plan.filter(({ dateKey }) => dateKey >= next.dateKey && dateKey < todayKey).length;

  const last = getPlanLabel(planEnd);
  const getRow = (label: string, dateKey: string): OutlookRow => {
    const days = Math.floor(reached + rate * getDaysBetween(base, dateKey) + 1e-6);
    const at = addDaysToDateKey(PLAN_START, Math.max(0, days - 1));
    return { label, plan: getPlanLabel(dateKey), pace: at >= planEnd ? `${last} 끝` : getPlanLabel(at) };
  };
  const sunday = getWeek(todayKey)[6];
  const weekEnd = sunday === todayKey ? addDaysToDateKey(sunday, 7) : sunday;
  // 하루치를 더 했을 때를 같은 방법으로 셈한다
  const boosted = boost ? getOutlook({ todayKey, percent: next.total, plan }, false) : null;
  return {
    leadDays,
    boostOn: boosted && boosted.finishOn < finishOn ? boosted.finishOn : null,
    planEnd,
    finishOn,
    rows: [
      getRow("오늘", todayKey),
      getRow(sunday === todayKey ? "다음 주 일요일" : "이번 주 일요일", weekEnd),
      ...(weekEnd < CODING_END ? [getRow(formatDay(CODING_END), CODING_END)] : []),
    ],
  };
}

const formatDays = (days: number) => (days === 1 ? "하루치" : `${days}일치`);

/** 앞섰는지와 끝나는 날을 화면마다 다르게 말하지 않게, 지금 페이스로 맞춘다 */
export function applyOutlook(pace: Pace, outlook: Outlook | null): Pace {
  if (!outlook || pace.status === "done") return pace;
  const { leadDays, finishOn } = outlook;
  const state: Pick<Pace, "status" | "title"> =
    leadDays > 0
      ? { status: "ahead", title: `계획보다 ${formatDays(leadDays)} 앞서 있어요` }
      : leadDays < 0
        ? { status: "behind", title: `계획보다 ${formatDays(-leadDays)} 밀렸어요` }
        : { status: "onTrack", title: "계획대로 가고 있어요" };
  return {
    ...pace,
    ...state,
    finishOn,
    lateDays: getDaysBetween(CODING_END, finishOn),
    phases: pace.phases.map((phase) => (phase.id === "coding" ? { ...phase, expected: [phase.expected[0], finishOn] } : phase)),
  };
}
