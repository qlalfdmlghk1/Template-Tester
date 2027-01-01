import { getStudyDateKey } from "@/shared/lib/date";
import type { InterviewAnswer } from "@/entities/interview-answer/model/interview-answer.type";
import type { JsLog, JsTest } from "@/entities/js-test/model/js-test.type";
import type { StudyDay, StudyStep } from "@/entities/study-day/model/study-day.type";
import { getJsStage, getNoteDays } from "@/entities/js-test/model/jsTest";
import { JS_PATH, JS_RETEST_PATH, JS_WARMUP_PATH, getJsTitle, getNoteDaysOf, isNextJsLabel } from "./routine";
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
}

export function getDayActivity({ dateKey, solvedUrls, jsTest, answers, day, csDueCount }: ActivitySource): DayActivity {
  return {
    solvedUrls,
    jsLog: jsTest?.log?.filter((entry) => entry.dateKey === dateKey).at(-1),
    passedNoteDays: new Set(jsTest ? getNoteDays(jsTest).flatMap((ids, index) => (ids.every((id) => jsTest.passedNotes.includes(id)) ? [index + 1] : [])) : []),
    didJsRetest: getJsStage(jsTest) === "done",
    didJsWarmup: !jsTest?.focus && ((jsTest?.warmup?.dateKey === dateKey && jsTest.warmup.isFinished) || jsTest?.focusDone?.dateKey === dateKey),
    practiced: answers.filter(({ practicedOn }) => practicedOn === dateKey).length,
    didReview: answers.some(({ reviewedOn }) => reviewedOn === dateKey),
    didCs: Boolean(day?.csReviewed) && csDueCount === 0,
  };
}

/** "내 답변 2개 연습하기"에서 연습할 수. 답변 연습이 아니면 0 */
export const getPracticeCount = ({ label }: Pick<StudyStep, "label">) => Number(label.match(/내 답변 (\d+)개/)?.[1] ?? 0);

function isStepDone({ path, label }: StudyStep, activity: DayActivity): boolean {
  if (!path) return false;
  if (activity.solvedUrls.has(path)) return true;
  if (path === JS_PATH) return activity.jsLog !== undefined;
  const noteDays = getNoteDaysOf(path);
  if (noteDays) return noteDays.every((day) => activity.passedNoteDays.has(day));
  if (path === JS_RETEST_PATH) return activity.didJsRetest;
  if (path === JS_WARMUP_PATH) return activity.didJsWarmup;
  if (path === "/theory/review") return activity.didCs;
  if (path !== "/interview") return false;
  const count = getPracticeCount({ label });
  return count > 0 ? activity.practiced >= count : activity.didReview;
}

/** 한 기록이 있는 순서는 누르지 않아도 체크된 것으로 보인다. 밀린 연습과 오늘 연습이 함께 있으면 연습한 수를 나눠 센다 */
export function checkSteps(steps: StudyStep[], activity: DayActivity): StudyStep[] {
  let practiced = activity.practiced - steps.reduce((sum, step) => sum + (step.isDone ? getPracticeCount(step) : 0), 0);
  return steps.map((step) => {
    if (step.isDone || !isStepDone(step, { ...activity, practiced })) return step;
    practiced -= getPracticeCount(step);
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
