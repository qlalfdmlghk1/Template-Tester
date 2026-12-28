import { addDaysToDateKey } from "@/shared/lib/date";
import type { JsResult, JsRun, JsTest, JsVariant } from "./js-test.type";

export const WARMUP_COUNT = 5;
const MAX_HISTORY = 50;
/** 이어서 맞힐수록 뜸하게 나온다 (일) */
const INTERVALS = [1, 3, 7, 14, 30];

export type JsStage = "test" | "note" | "retest" | "done";
/** 하루에 하나씩 할 점검 순서 */
export type JsStudyStage = Exclude<JsStage, "done">;
const STAGES: JsStudyStage[] = ["test", "note", "retest"];

const otherVariant = (variant: JsVariant): JsVariant => (variant === "a" ? "b" : "a");

const createRun = (ids: string[], variants: Record<string, JsVariant>): JsRun => ({ ids, variants, answers: {}, results: {}, isFinished: false });

export const getVariant = (run: JsRun, id: string): JsVariant => run.variants[id] ?? "a";

/** 새로 시작하는 점검. 지난번에 본 문제가 있으면 다른 문제로 낸다 */
export function createJsTest(ids: string[], previous?: JsTest): JsTest {
  const variants = Object.fromEntries(ids.map((id) => [id, previous ? otherVariant(getVariant(previous.test, id)) : "a"] as const));
  return { test: createRun(ids, variants), flags: [], passedNotes: [], retest: null, isCompleted: false, warmup: null, stats: previous?.stats ?? {}, history: previous?.history ?? [] };
}

export const getAnsweredCount = (run: JsRun) => run.ids.filter((id) => run.results[id]).length;
export const getCorrectCount = (run: JsRun) => run.ids.filter((id) => run.results[id]?.isCorrect).length;

/** 진단에서 틀렸거나 헷갈린 문법 */
export function getWeakIds({ test, flags }: JsTest): string[] {
  return test.isFinished ? test.ids.filter((id) => !test.results[id]?.isCorrect || flags.includes(id)) : [];
}

/** 지금 할 차례. 아직 시작하지 않았으면 진단부터 */
export function getJsStage(state: JsTest | null): JsStage {
  if (!state?.test.isFinished) return "test";
  const weak = getWeakIds(state);
  if (state.isCompleted || weak.length === 0) return "done";
  return state.retest || weak.every((id) => state.passedNotes.includes(id)) ? "retest" : "note";
}

/** 앞으로 남은 점검 순서 */
export function getStagesLeft(stage: JsStage): JsStudyStage[] {
  return stage === "done" ? [] : STAGES.slice(STAGES.indexOf(stage));
}

export type JsRunKind = "test" | "retest" | "warmup";

/** 제출한 답과 채점 결과를 적는다. 한 번 낸 답은 바꾸지 않는다 */
export function submitJsAnswer(state: JsTest, kind: JsRunKind, id: string, answer: string, result: JsResult, dateKey: string): JsTest {
  const run = state[kind];
  if (!run || run.results[id]) return state;
  const next = { ...run, answers: { ...run.answers, [id]: answer }, results: { ...run.results, [id]: result } };
  const streak = result.isCorrect ? (state.stats[id]?.streak ?? 0) + 1 : 0;
  return { ...state, [kind]: next, stats: { ...state.stats, [id]: { streak, seenOn: dateKey, variant: getVariant(run, id) } } };
}

/** 모두 푼 시험을 끝낸다. 진단과 재시험은 점수를 남긴다 */
export function finishJsRun(state: JsTest, kind: JsRunKind, dateKey: string): JsTest {
  const run = state[kind];
  if (!run || run.isFinished || getAnsweredCount(run) < run.ids.length) return state;
  const next: JsTest = { ...state, [kind]: { ...run, isFinished: true } };
  if (kind === "warmup") return next;
  const history = [...state.history, { dateKey, kind, correct: getCorrectCount(run), total: run.ids.length }].slice(-MAX_HISTORY);
  if (kind === "retest") return { ...next, history, isCompleted: true };
  // 맞혔어도 헷갈렸으면 틀린 것처럼 자주 다시 본다
  const stats = Object.fromEntries(Object.entries(state.stats).map(([id, stat]) => [id, state.flags.includes(id) ? { ...stat, streak: 0 } : stat]));
  return { ...next, history, stats };
}

/** 약점을 다른 문제로 다시 본다. 재시험을 마쳤으면 그중 틀린 것만 */
export function startRetest(state: JsTest): JsTest {
  const { retest, test } = state;
  const last = retest?.isFinished ? retest : test;
  const ids = retest?.isFinished ? retest.ids.filter((id) => !retest.results[id]?.isCorrect) : getWeakIds(state);
  return { ...state, retest: createRun(ids, Object.fromEntries(ids.map((id) => [id, otherVariant(getVariant(last, id))]))) };
}

/** 오늘 몸풀기로 풀 문제. 볼 때가 된 것 중 자주 틀린 것부터, 모자라면 오래된 것으로 채운다 */
export function pickWarmupIds({ stats }: Pick<JsTest, "stats">, ids: string[], dateKey: string): string[] {
  const ranked = ids.map((id) => {
    const { streak, seenOn } = stats[id] ?? { streak: 0, seenOn: "2000-01-01" };
    const dueOn = addDaysToDateKey(seenOn, INTERVALS[Math.min(streak, INTERVALS.length - 1)]);
    return { id, isDue: dueOn <= dateKey, streak, seenOn };
  });
  return ranked
    .sort((a, b) => Number(b.isDue) - Number(a.isDue) || (a.isDue ? a.streak - b.streak : 0) || a.seenOn.localeCompare(b.seenOn))
    .slice(0, WARMUP_COUNT)
    .map(({ id }) => id);
}

/** 오늘 몸풀기를 연다. 이미 열었으면 이어서 한다 */
export function openWarmup(state: JsTest, ids: string[], dateKey: string): JsTest {
  if (state.warmup?.dateKey === dateKey) return state;
  const picked = pickWarmupIds(state, ids, dateKey);
  const variants = Object.fromEntries(picked.map((id) => [id, state.stats[id] ? otherVariant(state.stats[id].variant) : "a"] as const));
  return { ...state, warmup: { ...createRun(picked, variants), dateKey } };
}
