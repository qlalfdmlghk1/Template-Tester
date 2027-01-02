import { addDaysToDateKey, getWeekday, parseDateKey, WEEKDAY_LABELS } from "@/shared/lib/date";
import type { AiceStudy } from "@/entities/aice/model/aiceStudy";
import type { InterviewAnswer } from "@/entities/interview-answer/model/interview-answer.type";
import type { JsStudyStep } from "@/entities/js-test/model/jsTest";
import type { StudyDay, StudyStep } from "@/entities/study-day/model/study-day.type";
import { checkSteps, getDayActivity, getLeftCounts, getPracticeCount, getStepNeed } from "./activity";
import { JS_PLAN } from "./pace";
import { ANSWER_MINUTES, JS_PATH, JS_WARMUP_PATH, ORIGINAL_SCHEDULE, getTotalMinutes } from "./routine";

/** 이날부터 못 한 것을 밀린 학습으로 넘긴다. 그전 기록은 이 기준으로 적지 않았다 */
const CARRY_START = "2027-01-01";
/** 이보다 오래된 것은 더 끌고 가지 않는다 */
const CARRY_DAYS = 7;

export type StepGroup = "late" | "today" | "early";

/** 처음 계획한 날과 견준 학습의 종류 */
export function getStepGroup({ from }: Pick<StudyStep, "from">, todayKey: string): StepGroup {
  if (!from || from === todayKey) return "today";
  return from < todayKey ? "late" : "early";
}

const GROUP_ORDER: StepGroup[] = ["late", "today", "early"];

/** 밀린 학습, 오늘의 학습, 선행 학습 순서로 놓는다 */
export function sortSteps(steps: StudyStep[], todayKey: string): StudyStep[] {
  return GROUP_ORDER.flatMap((group) => steps.filter((step) => getStepGroup(step, todayKey) === group));
}

/** "어제", "내일", "1월 4일 월요일" */
export function formatFrom(from: string, todayKey: string): string {
  if (from === addDaysToDateKey(todayKey, -1)) return "어제";
  if (from === addDaysToDateKey(todayKey, 1)) return "내일";
  const { month, day } = parseDateKey(from);
  return `${month}월 ${day}일 ${WEEKDAY_LABELS[getWeekday(from)]}요일`;
}

const CODING_DATES: ReadonlyMap<string, string> = new Map([...ORIGINAL_SCHEDULE.byDate].flatMap(([dateKey, problems]) => problems.map(({ url }) => [url, dateKey] as const)));

/** JS 문법을 처음 계획에서 하기로 한 날. 여러 날치를 묶었으면 가장 이른 날. 나중에 더한 문법이거나 며칠째인지 모르면 없다 */
function getJsDate({ stage, detail, isAdded }: JsStudyStep): string | undefined {
  const dates = [...JS_PLAN].filter(([, each]) => each === stage).map(([dateKey]) => dateKey);
  const first = stage === "note" ? Number(detail?.match(/^(\d+)(?:, \d+)*일차/)?.[1]) : 1;
  if (isAdded || !first) return undefined;
  return dates[Math.min(first, dates.length) - 1];
}

/** 차례로 이어지는 JS 문법과 코드트리에, 처음 계획에서 하기로 한 날을 적는다 */
export function markOrigins(steps: StudyStep[], todayKey: string, jsStep?: JsStudyStep): StudyStep[] {
  return steps.map((step) => {
    const isJs = step.path?.startsWith(JS_PATH) && step.path !== JS_WARMUP_PATH;
    const from = isJs ? jsStep && getJsDate(jsStep) : CODING_DATES.get(step.path ?? "");
    return from && from !== todayKey ? { ...step, from } : step;
  });
}

/** 그날 못 하면 다음 날로 넘길 학습. JS 문법과 코드트리는 차례가 저절로 밀려 여기서 세지 않는다 */
export const isCarried = ({ label }: Pick<StudyStep, "label">) => /^(면접 대비|AICE|CS 필기|모델링|틀린 전처리)/.test(label);

/** 그날 외울 것이 바뀌어도 AICE는 하루에 하나라 같은 것으로 본다 */
const toKeyName = (label: string) => label.replace(/^AICE.*/, "AICE").replace(/\d+/g, "");
const toCurrentKey = (key: string) => key.replace(/\|AICE.*/, "|AICE");

/** 밀린 학습을 가리키는 이름. 일부만 해서 개수가 바뀌어도 같은 것으로 본다 */
export const getCarryKey = ({ from, label }: Pick<StudyStep, "from" | "label">) => `${from}|${toKeyName(label)}`;

/** 진행 중인 학습을 가리키는 이름. 코드트리는 문제 주소로 알아본다 */
export const getStepKey = (step: Pick<StudyStep, "from" | "label" | "path">, todayKey: string) => (step.path?.startsWith("https://") ? step.path : getCarryKey({ from: step.from ?? todayKey, label: step.label }));

interface CarrySource {
  days: ReadonlyMap<string, StudyDay>;
  todayKey: string;
  answers: Pick<InterviewAnswer, "practicedOn" | "reviewedOn">[];
  aice: AiceStudy | null;
  /** 시작을 누르지 않은 날에 하기로 했던 학습 */
  getPlannedSteps: (dateKey: string) => StudyStep[];
}

/** 어제까지 못 한 학습을 오래된 순서로. 나중에 한 것과 뺀 것은 없앤다 */
export function getCarriedSteps({ days, todayKey, answers, aice, getPlannedSteps }: CarrySource): StudyStep[] {
  const dropped = new Set([...days.values()].flatMap(({ droppedSteps }) => droppedSteps.map(toCurrentKey)));
  const start = [CARRY_START, addDaysToDateKey(todayKey, -CARRY_DAYS)].sort().at(-1)!;
  let open: StudyStep[] = [];

  for (let dateKey = start; dateKey < todayKey; dateKey = addDaysToDateKey(dateKey, 1)) {
    const day = days.get(dateKey);
    const sessions = day?.sessions ?? [];
    const all = sessions.length > 0 ? sessions.flatMap(({ steps }) => steps) : getPlannedSteps(dateKey);
    const activity = getDayActivity({ dateKey, solvedUrls: new Set(), jsTest: null, answers, day, csDueCount: 0, aice });
    const saved = new Set(all.filter(({ from, isDone }) => from && isDone).map(getCarryKey));
    const own = all.filter((step) => !step.from && isCarried(step)).map((step) => ({ ...step, from: dateKey }));
    const waiting = [...open.filter((step) => !saved.has(getCarryKey(step))), ...own];

    // 연습한 답변은 이미 체크한 것을 빼고 오래된 것부터 친다
    const rest = getLeftCounts(all, activity);
    open = waiting.flatMap((step) => {
      if (step.isDone) return [];
      const need = getStepNeed(step);
      if (!need) return checkSteps([step], activity)[0].isDone ? [] : [step];
      const used = Math.min(need.count, Math.max(0, rest[need.kind]));
      const left = need.count - used;
      if (need.kind === "aiceCount" && left > 0) return [step];
      rest[need.kind] -= used;
      const count = getPracticeCount(step);
      return left === 0 ? [] : [{ ...step, label: step.label.replace(String(count), String(left)), minutes: left * ANSWER_MINUTES }];
    });
  }
  return open.filter((step) => !dropped.has(getCarryKey(step)));
}

/** 그날 하기로 한 면접, AICE, CS 필기와 끝낸 날. 나중에 했지만 언제인지 모르면 그날 한 것으로 본다 */
export function getDaySteps(dateKey: string, source: CarrySource & { carried: StudyStep[] }): { step: StudyStep; doneOn: string | null }[] {
  const { days, todayKey, answers, aice, getPlannedSteps, carried } = source;
  const day = days.get(dateKey);
  const sessions = day?.sessions ?? [];
  const all = sessions.length > 0 ? sessions.flatMap(({ steps }) => steps) : dateKey < CARRY_START ? [] : getPlannedSteps(dateKey);
  const activity = getDayActivity({ dateKey, solvedUrls: new Set(), jsTest: null, answers, day, csDueCount: 0, aice });
  const open = new Set(carried.map(getCarryKey));
  const dropped = new Set([...days.values()].flatMap(({ droppedSteps }) => droppedSteps.map(toCurrentKey)));

  return checkSteps(all, activity)
    .filter((step) => !step.from && isCarried(step) && !dropped.has(getCarryKey({ from: dateKey, label: step.label })))
    .map((step) => {
      const key = getCarryKey({ from: dateKey, label: step.label });
      const later = [...days.values()]
        .filter((each) => each.dateKey > dateKey && each.sessions.some(({ steps }) => steps.some((item) => item.isDone && item.from === dateKey && getCarryKey(item) === key)))
        .map((each) => each.dateKey)
        .sort()[0];
      const isOpen = dateKey >= todayKey || open.has(key) || dateKey < addDaysToDateKey(todayKey, -CARRY_DAYS);
      return { step, doneOn: step.isDone ? dateKey : (later ?? (isOpen ? null : dateKey)) };
    });
}

/** 오늘의 학습을 하고 남는 시간에 들어갈 만큼만 오래된 것부터 고른다 */
export function pickCarried(steps: StudyStep[], minutes: number): StudyStep[] {
  return steps.reduce<StudyStep[]>((picked, step) => (getTotalMinutes(picked) + step.minutes <= minutes ? [...picked, step] : picked), []);
}

/** 오늘 꼭 할 것을 몇 개 했는지. 선행 학습은 하지 않아도 된다 */
export function countRequired(steps: StudyStep[], todayKey: string): { done: number; total: number } {
  const required = steps.filter((step) => getStepGroup(step, todayKey) !== "early");
  return { done: required.filter(({ isDone }) => isDone).length, total: required.length };
}
