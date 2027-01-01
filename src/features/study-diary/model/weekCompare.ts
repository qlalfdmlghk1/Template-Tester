import type { JsTest } from "@/entities/js-test/model/js-test.type";
import { getNoteDays } from "@/entities/js-test/model/jsTest";
import type { StudyStep } from "@/entities/study-day/model/study-day.type";
import { getPracticeCount } from "./activity";
import { JS_PLAN, getDaysBetween } from "./pace";
import { ORIGINAL_SCHEDULE } from "./routine";
import type { StudyArea } from "./routine";

/** 처음 계획에 있던 학습 하나와 그것을 끝낸 날 */
export interface PlanUnit {
  label: string;
  area: StudyArea;
  plannedOn: string;
  /** 끝낸 날. 아직이면 null */
  doneOn: string | null;
}

export interface DoneItem {
  label: string;
  area: StudyArea;
  /** 계획보다 빨리 끝낸 날 수. 늦었으면 음수, 계획에 없던 것이면 null */
  lead: number | null;
}

export type CompareStatus = "early" | "onTime" | "late" | "left" | "planned" | "none";

export interface CompareDay {
  dateKey: string;
  planned: (PlanUnit & { isLeft: boolean })[];
  done: DoneItem[];
  status: CompareStatus;
  leftCount: number;
}

const JS_NAMES = { test: "JS 진단평가", note: "JS 외우기", retest: "JS 재시험" };

/** 약점 노트의 날마다, 계획할 때 있던 문법을 다 외운 날. 날짜를 적기 전에 외운 것은 앞뒤 기록으로 짐작한다 */
function getNoteDates(state: JsTest): (string | null)[] {
  const isAdded = (id: string) => state.addedIds?.includes(id) ?? false;
  const exact = getNoteDays(state).map((ids): { isDone: boolean; on: string | null } => {
    const own = ids.filter((id) => !isAdded(id));
    const dates = own.map((id) => state.passedOn?.[id]);
    const isDone = own.every((id) => state.passedNotes.includes(id));
    return { isDone, on: isDone && dates.every(Boolean) ? (dates as string[]).sort().at(-1)! : null };
  });
  const logged = (state.log ?? []).filter(({ stage }) => stage === "note").map(({ dateKey }) => dateKey).sort();
  return exact.map(({ isDone, on }, index) => {
    if (!isDone || on) return on;
    const next = exact.slice(index + 1).find((each) => each.on)?.on;
    // 다음 날 것을 외운 날보다 앞선 기록 가운데, 날마다 하나씩 했다고 본다
    const before = logged.filter((dateKey) => !next || dateKey < next);
    return before[Math.min(index, before.length - 1)] ?? next ?? null;
  });
}

export function getJsUnits(state: JsTest | null): PlanUnit[] {
  const findLog = (stage: "test" | "retest") => state?.log?.filter((entry) => entry.stage === stage).map(({ dateKey }) => dateKey).sort()[0] ?? null;
  const isTested = state?.test.isFinished ?? false;
  const noteDates = state && isTested ? getNoteDates(state) : [];
  let order = 0;
  return [...JS_PLAN].flatMap(([plannedOn, stage]): PlanUnit[] => {
    if (stage === "test") return [{ area: "coding", label: JS_NAMES.test, plannedOn, doneOn: findLog("test") ?? (isTested ? plannedOn : null) }];
    if (stage === "retest") return [{ area: "coding", label: JS_NAMES.retest, plannedOn, doneOn: findLog("retest") }];
    order += 1;
    // 외울 것이 계획보다 적은 날로 나뉘었으면 그날 것은 없다
    if (isTested && order > noteDates.length) return [];
    return [{ area: "coding", label: `${JS_NAMES.note} ${order}일차`, plannedOn, doneOn: noteDates[order - 1] ?? null }];
  });
}

/** 계획을 세운 뒤에 더한 문법을 날마다 외운 수 */
function getAddedCounts(state: JsTest | null): Map<string, number> {
  const counts = new Map<string, number>();
  state?.addedIds?.forEach((id) => {
    const dateKey = state.passedOn?.[id];
    if (dateKey && state.passedNotes.includes(id)) counts.set(dateKey, (counts.get(dateKey) ?? 0) + 1);
  });
  return counts;
}

/** 면접, AICE, CS 필기를 짧게 부르는 이름 */
function getStepName(step: Pick<StudyStep, "label">): string {
  const count = getPracticeCount(step);
  if (count > 0) return `면접 ${count}개`;
  return step.label.startsWith("AICE") ? "AICE" : step.label.startsWith("CS") ? "CS 필기" : step.label;
}

function getStepArea(step: Pick<StudyStep, "label">): StudyArea {
  if (step.label.startsWith("CS")) return "cs";
  return step.label.startsWith("면접") ? "interview" : "aice";
}

interface CompareSource {
  week: string[];
  todayKey: string;
  /** 오늘 잘 시간이 지났는지. 지났으면 오늘 못 한 것도 남은 것으로 본다 */
  isTodayOver: boolean;
  jsTest: JsTest | null;
  /** 코드트리 문제마다 처음 풀거나 정답을 본 날 */
  solved: { url: string; dateKey: string }[];
  skippedUrls: ReadonlySet<string>;
  /** 그날 하기로 한 면접, AICE, CS 필기와 끝낸 날 */
  getDaySteps: (dateKey: string) => { step: StudyStep; doneOn: string | null }[];
}

/** 같은 날 계획해 같은 날 끝낸 코드트리 문제는 한 줄로 묶는다 */
function getCodingUnits(solved: CompareSource["solved"], skippedUrls: ReadonlySet<string>): PlanUnit[] {
  const doneOn = new Map(solved.map(({ url, dateKey }) => [url, dateKey]));
  return [...ORIGINAL_SCHEDULE.byDate].flatMap(([plannedOn, problems]) => {
    const groups = new Map<string | null, number>();
    problems.filter(({ url }) => doneOn.has(url) || !skippedUrls.has(url)).forEach(({ url }) => groups.set(doneOn.get(url) ?? null, (groups.get(doneOn.get(url) ?? null) ?? 0) + 1));
    return [...groups].map(([date, count]) => ({ area: "coding" as const, label: `코드트리 ${count}문제`, plannedOn, doneOn: date }));
  });
}

/** 한 주의 처음 계획과 실제로 한 것을 날마다 나란히 놓는다 */
export function compareWeek({ week, todayKey, isTodayOver, jsTest, solved, skippedUrls, getDaySteps }: CompareSource): CompareDay[] {
  const added = getAddedCounts(jsTest);
  const units: PlanUnit[] = [
    ...getJsUnits(jsTest),
    ...getCodingUnits(solved, skippedUrls),
    ...week.flatMap((dateKey) => getDaySteps(dateKey).map(({ step, doneOn }) => ({ area: getStepArea(step), label: getStepName(step), plannedOn: dateKey, doneOn }))),
  ];

  return week.map((dateKey): CompareDay => {
    const isOver = dateKey < todayKey || (dateKey === todayKey && isTodayOver);
    const planned = units.filter(({ plannedOn }) => plannedOn === dateKey).map((unit) => ({ ...unit, isLeft: isOver && unit.doneOn === null }));
    const extra = added.get(dateKey);
    const done: DoneItem[] = [
      ...units.filter(({ doneOn }) => doneOn === dateKey).map(({ label, area, plannedOn }) => ({ label, area, lead: getDaysBetween(dateKey, plannedOn) })),
      ...(extra ? [{ area: "coding" as const, label: `JS 추가 문제 ${extra}개`, lead: null }] : []),
    ];
    const leftCount = planned.filter(({ isLeft }) => isLeft).length;
    const getStatus = (): CompareStatus => {
      if (leftCount > 0) return "left";
      if (done.some(({ lead }) => lead !== null && lead > 0)) return "early";
      if (planned.length === 0) return "none";
      if (planned.some(({ doneOn }) => doneOn === null)) return "planned";
      return planned.some(({ doneOn }) => doneOn! > dateKey) ? "late" : "onTime";
    };
    return { dateKey, planned, done, status: getStatus(), leftCount };
  });
}

/** 계획보다 빨리 끝낸 것과 못 하고 남은 것의 수 */
export function countCompare(days: CompareDay[]): { early: number; left: number } {
  return {
    early: days.flatMap(({ done }) => done).filter(({ lead }) => lead !== null && lead > 0).length,
    left: days.reduce((sum, { leftCount }) => sum + leftCount, 0),
  };
}
