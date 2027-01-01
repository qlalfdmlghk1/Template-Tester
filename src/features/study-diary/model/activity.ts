import { getStudyDateKey } from "@/shared/lib/date";
import { AICE_PER_DAY, getWrittenCount } from "@/entities/aice/model/aiceStudy";
import type { AiceStudy } from "@/entities/aice/model/aiceStudy";
import type { InterviewAnswer } from "@/entities/interview-answer/model/interview-answer.type";
import type { JsLog, JsTest } from "@/entities/js-test/model/js-test.type";
import type { StudyDay, StudyStep } from "@/entities/study-day/model/study-day.type";
import { getJsStage, getNoteDays } from "@/entities/js-test/model/jsTest";
import { AICE_PATH, JS_PATH, JS_RETEST_PATH, JS_WARMUP_PATH, getJsTitle, getNoteDaysOf, isNextJsLabel } from "./routine";
import type { DayPlanTask } from "./routine";

/** 앱에 남은 기록으로 아는, 하루에 한 공부 */
export interface DayActivity {
  /** 코드트리에서 혼자 풀어 제출한 문제 */
  solvedUrls: ReadonlySet<string>;
  jsLog?: JsLog;
  /** 약점 노트에서 다 외운 날 (1부터) */
  passedNoteDays: ReadonlySet<number>;
  didJsRetest: boolean;
  /** JS 문법 몸풀기나 집중 훈련을 마쳤는지 */
  didJsWarmup: boolean;
  /** 연습한 면접 답변 수 */
  practiced: number;
  /** 이동하며 면접 답변을 읽었는지 */
  didReview: boolean;
  /** 안 보고 쓴 AICE 코드 수 */
  aiceCount: number;
  /** 다시 풀 CS 오답을 다 풀었는지 */
  didCs: boolean;
}

interface ActivitySource {
  dateKey: string;
  solvedUrls: ReadonlySet<string>;
  jsTest: JsTest | null;
  answers: Pick<InterviewAnswer, "practicedOn" | "reviewedOn">[];
  day: Pick<StudyDay, "csReviewed"> | undefined;
  csDueCount: number;
  aice: AiceStudy | null;
}

export function getDayActivity({ dateKey, solvedUrls, jsTest, answers, day, csDueCount, aice }: ActivitySource): DayActivity {
  return {
    solvedUrls,
    jsLog: jsTest?.log?.filter((entry) => entry.dateKey === dateKey).at(-1),
    passedNoteDays: new Set(jsTest ? getNoteDays(jsTest).flatMap((ids, index) => (ids.every((id) => jsTest.passedNotes.includes(id)) ? [index + 1] : [])) : []),
    didJsRetest: getJsStage(jsTest) === "done",
    didJsWarmup: !jsTest?.focus && ((jsTest?.warmup?.dateKey === dateKey && jsTest.warmup.isFinished) || jsTest?.focusDone?.dateKey === dateKey),
    practiced: answers.filter(({ practicedOn }) => practicedOn === dateKey).length,
    didReview: answers.some(({ reviewedOn }) => reviewedOn === dateKey),
    aiceCount: getWrittenCount(aice, dateKey),
    didCs: Boolean(day?.csReviewed) && csDueCount === 0,
  };
}

/** "내 답변 2개 연습하기"에서 연습할 수. 답변 연습이 아니면 0 */
export const getPracticeCount = ({ label }: Pick<StudyStep, "label">) => Number(label.match(/내 답변 (\d+)개/)?.[1] ?? 0);

/** "AICE 코드 외우기: 머신러닝 모델 3개"에서 외울 수. 개수를 적기 전의 이름이면 하루 몫으로 본다 */
const getAiceCount = ({ label, path }: Pick<StudyStep, "label" | "path">) => (path === AICE_PATH && label.startsWith("AICE") ? Number(label.match(/(\d+)개$/)?.[1] ?? AICE_PER_DAY) : 0);

/** 같은 종류의 학습이 둘이면 한 수를 나눠 세야 하는 것 */
export function getStepNeed(step: Pick<StudyStep, "label" | "path">): { kind: "practiced" | "aiceCount"; count: number } | null {
  const practice = getPracticeCount(step);
  if (practice > 0) return { kind: "practiced", count: practice };
  const aice = getAiceCount(step);
  return aice > 0 ? { kind: "aiceCount", count: aice } : null;
}

function isStepDone({ path, label }: StudyStep, activity: DayActivity): boolean {
  if (!path) return false;
  if (activity.solvedUrls.has(path)) return true;
  if (path === JS_PATH) return activity.jsLog !== undefined;
  const noteDays = getNoteDaysOf(path);
  if (noteDays) return noteDays.every((day) => activity.passedNoteDays.has(day));
  if (path === JS_RETEST_PATH) return activity.didJsRetest;
  if (path === JS_WARMUP_PATH) return activity.didJsWarmup;
  if (path === "/theory/review") return activity.didCs;
  const aice = getAiceCount({ path, label });
  if (aice > 0) return activity.aiceCount >= aice;
  if (path !== "/interview") return false;
  const count = getPracticeCount({ label });
  return count > 0 ? activity.practiced >= count : activity.didReview;
}

/** 오늘 한 수에서 이미 체크한 것을 뺀 나머지 */
export function getLeftCounts(steps: StudyStep[], { practiced, aiceCount }: DayActivity): Pick<DayActivity, "practiced" | "aiceCount"> {
  const left = { practiced, aiceCount };
  steps.forEach((step) => {
    const need = step.isDone ? getStepNeed(step) : null;
    if (need) left[need.kind] -= need.count;
  });
  return left;
}

/** 한 기록이 있는 순서는 누르지 않아도 체크된 것으로 보인다. 밀린 연습과 오늘 연습이 함께 있으면 연습한 수를 나눠 센다 */
export function checkSteps(steps: StudyStep[], activity: DayActivity): StudyStep[] {
  const left = getLeftCounts(steps, activity);
  return steps.map((step) => {
    if (step.isDone || !isStepDone(step, { ...activity, ...left })) return step;
    const need = getStepNeed(step);
    if (need) left[need.kind] -= need.count;
    return { ...step, isDone: true };
  });
}

interface DoneTaskSource {
  jsLog: JsLog[];
  solves: { title: string; solvedAt: string | number | Date }[];
  answers: Pick<InterviewAnswer, "practicedOn">[];
  days: Pick<StudyDay, "dateKey" | "todos" | "sessions">[];
}

/** 날마다 시작을 누르지 않고 한 공부. 직접 시작한 공부에 이미 있는 JS 문법은 다시 적지 않는다 */
export function getDoneTasks({ jsLog, solves, answers, days }: DoneTaskSource): Map<string, DayPlanTask[]> {
  const byDate = new Map<string, DayPlanTask[]>();
  const add = (dateKey: string, task: DayPlanTask) => byDate.set(dateKey, [...(byDate.get(dateKey) ?? []), task]);
  const sessionLabels = new Map(days.map(({ dateKey, sessions }) => [dateKey, sessions.map(({ label }) => label)]));

  jsLog.forEach(({ dateKey, stage, detail }) => {
    const isListed = sessionLabels.get(dateKey)?.some((label) => label.startsWith(getJsTitle(stage)) || (label.startsWith("JS 문법") && !isNextJsLabel(label)));
    if (!isListed) add(dateKey, { area: "coding", label: getJsTitle(stage), detail, minutes: null });
  });
  solves.forEach(({ title, solvedAt }) => add(getStudyDateKey(new Date(solvedAt)), { area: "coding", label: title, minutes: null }));
  const practiced = new Map<string, number>();
  answers.forEach(({ practicedOn }) => practicedOn && practiced.set(practicedOn, (practiced.get(practicedOn) ?? 0) + 1));
  practiced.forEach((count, dateKey) => add(dateKey, { area: "interview", label: `면접 답변 ${count}개 연습`, minutes: null }));
  days.forEach(({ dateKey, todos }) => todos.filter(({ done }) => done).forEach(({ text }) => add(dateKey, { area: null, tag: "할 일", label: text, minutes: null })));
  return byDate;
}
