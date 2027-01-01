import { addDaysToDateKey } from "@/shared/lib/date";
import { SHAPE_COUNT } from "./drillKit";
import { JS_TOPICS, getTopicOf } from "./topics";
import type { JsFocus, JsResult, JsRun, JsStat, JsTest, JsVariant } from "./js-test.type";

export const WARMUP_COUNT = 5;
/** 잊을 때가 된 문법을 한 번에 다시 보는 수 */
export const REVIEW_COUNT = 10;
const MAX_HISTORY = 50;
/** 이어서 맞힐수록 뜸하게 나온다 (일) */
const INTERVALS = [1, 3, 7, 14, 30];

export type JsStage = "test" | "note" | "retest" | "done";
/** 하루에 하나씩 할 점검 순서 */
export type JsStudyStage = Exclude<JsStage, "done">;
const STAGES: JsStudyStage[] = ["test", "note", "retest"];

/** 이만큼 틀리면 집중 훈련을 한다 */
const FOCUS_MISSES = 2;
/** 이만큼 이어서 맞히면 통과한다 */
export const FOCUS_STREAK = 3;
/** 코테 시간을 지키려고 하루에 권하는 개수 */
export const FOCUS_PER_DAY = 2;

const otherVariant = (variant: JsVariant): JsVariant => (variant === "a" ? "b" : "a");

const createSeed = () => Math.floor(Math.random() * 1e9);

/** 지난번과 모양이 다른 새 문제. 숫자와 조건은 씨앗으로 정한다 */
export function createVariant(last?: JsVariant, seed = createSeed()): JsVariant {
  const shape = last?.includes(":") ? (Number(last.split(":")[0]) + 1) % SHAPE_COUNT : seed % SHAPE_COUNT;
  return `${shape}:${seed}`;
}

const createRun = (ids: string[], variants: Record<string, JsVariant>): JsRun => ({ ids, variants, answers: {}, results: {}, isFinished: false });

export const getVariant = (run: JsRun, id: string): JsVariant => run.variants[id] ?? "a";

/** 새로 시작하는 점검. 지난번에 본 문제가 있으면 다른 문제로 낸다 */
export function createJsTest(ids: string[], previous?: JsTest): JsTest {
  const variants = Object.fromEntries(ids.map((id) => [id, previous ? otherVariant(getVariant(previous.test, id)) : "a"] as const));
  return { test: createRun(ids, variants), flags: [], passedNotes: [], retest: null, isCompleted: false, warmup: null, stats: previous?.stats ?? {}, history: previous?.history ?? [], log: previous?.log ?? [], hardIds: previous?.hardIds ?? [] };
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

/** 하루에 외울 문법 수 */
const NOTES_PER_DAY = 17;
/** 이만큼만 남았으면 다음 날 것과 같이 외운다 */
const MAX_LEFTOVER = 3;

/** 약점을 주제 순서대로 묶어 하루씩 나눈다. 외운 것도 그대로 두어 묶음이 바뀌지 않는다 */
export function getNoteDays(state: JsTest): string[][] {
  const weak = getWeakIds(state);
  const added = weak.filter((id) => state.addedIds?.includes(id));
  const byTopic = (ids: string[]) => JS_TOPICS.map((_, topic) => ids.filter((id) => getTopicOf(id) === topic)).filter((group) => group.length > 0);
  const split = (ids: string[]) =>
    byTopic(ids).reduce<string[][]>((groups, group) => {
      const last = groups[groups.length - 1];
      return last && last.length + group.length <= NOTES_PER_DAY ? [...groups.slice(0, -1), [...last, ...group]] : [...groups, group];
    }, []);

  const days = split(weak.filter((id) => !added.includes(id)));
  if (days.length === 0) return split(added);
  // 나중에 더한 것은 날짜를 다시 나누지 않고 그 주제를 외우는 날에 붙인다. 없는 주제면 바로 앞 주제의 날에 붙인다
  const findDay = (id: string) => {
    const topic = getTopicOf(id);
    const same = days.findIndex((ids) => ids.some((each) => getTopicOf(each) === topic));
    return same >= 0 ? same : Math.max(0, days.filter((ids) => ids.some((each) => getTopicOf(each) < topic)).length - 1);
  };
  return days.map((ids, day) => byTopic([...ids, ...added.filter((id) => findDay(id) === day)]).flat());
}

/** 하루에 할 점검 하나 */
export interface JsStudyStep {
  stage: JsStudyStage;
  /** 외울 주제나 풀 문제 수 */
  detail?: string;
  /** 계획을 세운 뒤에 더한 문법만 남았는지. 처음 계획에는 없던 것이다 */
  isAdded?: boolean;
}

/** 앞으로 하루에 하나씩 할 점검. 외울 것이 많으면 여러 날로 나눈다 */
export function getStudySteps(state: JsTest | null): JsStudyStep[] {
  const stage = getJsStage(state);
  if (stage === "done") return [];
  if (!state || stage === "test") return STAGES.map((each) => ({ stage: each }));
  const weak = getWeakIds(state);
  const count = state.retest && !state.retest.isFinished ? state.retest.ids.length - getAnsweredCount(state.retest) : weak.length;
  const retest: JsStudyStep = { stage: "retest", detail: `${count}문제` };
  if (stage === "retest") return [retest];

  const days = getNoteDays(state);
  const left = days
    .map((ids) => ids.filter((id) => !state.passedNotes.includes(id)))
    .filter((ids) => ids.length > 0)
    .reduce<string[][]>((groups, ids) => {
      const last = groups[groups.length - 1];
      return last && last.length <= MAX_LEFTOVER ? [...groups.slice(0, -1), [...last, ...ids]] : [...groups, ids];
    }, []);
  // 약점 노트의 어느 칸을 하면 되는지 알 수 있게 며칠째인지 적는다
  const getDayName = (ids: string[]) => `${days.flatMap((group, index) => (group.some((id) => ids.includes(id)) ? [index + 1] : [])).join(", ")}일차`;
  const notes = left.map((ids): JsStudyStep => ({ stage: "note", detail: `${getDayName(ids)} ${getTopicNames(ids).join(", ")} ${ids.length}개`, ...(ids.every((id) => state.addedIds?.includes(id)) && { isAdded: true }) }));
  return [...notes, retest];
}

export const getTopicNames = (ids: string[]) => [...new Set(ids.map(getTopicOf))].map((topic) => JS_TOPICS[topic]);

export type JsRunKind = "test" | "retest" | "warmup" | "review";

/** 제출한 답과 채점 결과를 적는다. 한 번 낸 답은 바꾸지 않는다 */
export function submitJsAnswer(state: JsTest, kind: JsRunKind, id: string, answer: string, result: JsResult, dateKey: string): JsTest {
  const run = state[kind];
  if (!run || run.results[id]) return state;
  const next = { ...run, answers: { ...run.answers, [id]: answer }, results: { ...run.results, [id]: result } };
  const last = state.stats[id];
  const streak = result.isCorrect ? (last?.streak ?? 0) + 1 : 0;
  const misses = result.isCorrect ? (streak >= 2 ? 0 : (last?.misses ?? 0)) : (last?.misses ?? 0) + 1;
  // 집중 훈련을 하고 다음 날에도 맞혔으면 이제 아는 것이다
  const hardIds = result.isCorrect && last?.isChecking ? state.hardIds?.filter((each) => each !== id) : state.hardIds;
  return { ...state, [kind]: next, ...(hardIds && { hardIds }), stats: { ...state.stats, [id]: { streak, seenOn: dateKey, variant: getVariant(run, id), misses } } };
}

/** 진단을 마친 뒤에 더해져 아직 풀지 않은 문법 */
export const getUnsolvedIds = ({ test }: JsTest, ids: string[]): string[] => (test.isFinished ? ids.filter((id) => !test.results[id]) : []);

/** 나중에 더한 문제의 답을 끝난 진단에 보탠다. 먼저 푼 답과 지난 점수는 건드리지 않는다 */
export function addJsAnswer(state: JsTest, id: string, answer: string, result: JsResult, dateKey: string): JsTest {
  const { test } = state;
  if (!test.isFinished || test.results[id]) return state;
  const opened = { ...state, test: { ...test, ids: [...test.ids.filter((each) => each !== id), id], variants: { ...test.variants, [id]: "a" as const } } };
  return { ...submitJsAnswer(opened, "test", id, answer, result, dateKey), addedIds: [...(state.addedIds ?? []), id] };
}

/** 더한 문제를 다 풀었을 때. 맞혔어도 헷갈렸으면 자주 다시 본다 */
export function finishAdded(state: JsTest, ids: string[]): JsTest {
  const flagged = ids.filter((id) => state.flags.includes(id) && state.stats[id]);
  return flagged.length > 0 ? { ...state, stats: { ...state.stats, ...Object.fromEntries(flagged.map((id) => [id, { ...state.stats[id], streak: 0 }])) } } : state;
}

/** 문제마다 가장 최근 재시험을 맞혔는지 */
export function getRetested(state: JsTest): Record<string, boolean> {
  const { retest, retested = {}, isCompleted, addedIds = [] } = state;
  const now = Object.fromEntries((retest?.ids ?? []).filter((id) => retest!.results[id]).map((id) => [id, retest!.results[id].isCorrect]));
  // 따로 남기기 전의 기록이다. 재시험을 마친 뒤에는 틀린 것만 다시 내므로, 다시 나오지 않은 약점은 앞에서 맞힌 것이다
  const passed = isCompleted && retest ? getWeakIds(state).filter((id) => !retest.ids.includes(id) && !addedIds.includes(id)) : [];
  return { ...Object.fromEntries(passed.map((id) => [id, true])), ...retested, ...now };
}

/** 재시험을 마쳤을 때 아직 통과하지 못한 것. 그 뒤에 더한 문제에서 틀린 것도 넣는다 */
export function getRetestLeftIds(state: JsTest): string[] {
  const ids = state.retest?.ids ?? [];
  const added = getWeakIds(state).filter((id) => state.addedIds?.includes(id) && !ids.includes(id) && !getRetested(state)[id]);
  return [...ids.filter((id) => !state.retest!.results[id]?.isCorrect), ...added];
}

/** 모두 푼 시험을 끝낸다. 진단과 재시험은 점수를 남긴다 */
export function finishJsRun(state: JsTest, kind: JsRunKind, dateKey: string): JsTest {
  const run = state[kind];
  if (!run || run.isFinished || getAnsweredCount(run) < run.ids.length) return state;
  const next: JsTest = { ...state, [kind]: { ...run, isFinished: true } };
  if (kind === "warmup" || kind === "review") return next;
  const history = [...state.history, { dateKey, kind, correct: getCorrectCount(run), total: run.ids.length }].slice(-MAX_HISTORY);
  const log = [...(state.log ?? []), { dateKey, stage: kind, detail: `${run.ids.length}문제` }];
  if (kind === "retest") return { ...next, history, log, isCompleted: true };
  // 맞혔어도 헷갈렸으면 틀린 것처럼 자주 다시 본다
  const stats = Object.fromEntries(Object.entries(state.stats).map(([id, stat]) => [id, state.flags.includes(id) ? { ...stat, streak: 0 } : stat]));
  return { ...next, history, log, stats };
}

/** 약점 하나를 외웠다고 적는다. 하루에 외울 묶음을 다 외우면 그날 공부를 마친 것으로 남긴다 */
export function passNote(state: JsTest, id: string, dateKey: string): JsTest {
  if (state.passedNotes.includes(id)) return state;
  const passedOn = { ...state.passedOn, [id]: dateKey };
  const next: JsTest = { ...state, passedNotes: [...state.passedNotes, id], passedOn };
  const isPassed = (each: string) => next.passedNotes.includes(each);
  const isGroupDone = getNoteDays(next).find((ids) => ids.includes(id))?.every(isPassed) ?? false;
  const todays = getWeakIds(next).filter((each) => passedOn[each] === dateKey);
  // 전날 남긴 몇 개만 마저 외운 것은 그날 할 것을 다 한 게 아니다
  const isEnough = todays.length > MAX_LEFTOVER || getWeakIds(next).every(isPassed);
  if (!isGroupDone || !isEnough) return next;
  const rest = (state.log ?? []).filter((entry) => entry.dateKey !== dateKey || entry.stage !== "note");
  return { ...next, log: [...rest, { dateKey, stage: "note", detail: `${getTopicNames(todays).join(", ")} ${todays.length}개` }] };
}

/** 나중에 다시 보기 표시를 켜고 끈다 */
export function toggleHard(state: JsTest, id: string): JsTest {
  const hardIds = state.hardIds ?? [];
  return { ...state, hardIds: hardIds.includes(id) ? hardIds.filter((each) => each !== id) : [...hardIds, id] };
}

/** 약점을 다른 문제로 다시 본다. 재시험을 마쳤으면 그중 틀린 것만 */
export function startRetest(state: JsTest): JsTest {
  const { retest, test } = state;
  const ids = retest?.isFinished ? getRetestLeftIds(state) : getWeakIds(state);
  const getLast = (id: string) => getVariant(retest?.isFinished && retest.ids.includes(id) ? retest : test, id);
  return { ...state, retested: getRetested(state), retest: createRun(ids, Object.fromEntries(ids.map((id) => [id, createVariant(getLast(id))]))) };
}

/** 다시 볼 날. 훈련한 것은 다음 날 확인하고, 이어서 맞힐수록 멀어진다 */
const getDueOn = ({ streak, seenOn, isChecking }: Pick<JsStat, "streak" | "seenOn" | "isChecking">) =>
  addDaysToDateKey(seenOn, isChecking ? 1 : INTERVALS[Math.min(streak, INTERVALS.length - 1)]);

/** 마지막으로 풀었을 때 맞혔는지. 시험, 훈련, 몸풀기를 모두 본다. 맞혔어도 헷갈렸으면 아직 아는 게 아니다 */
export function isKnown(state: JsTest, id: string): boolean {
  const stat = state.stats[id];
  if (stat && stat.streak > 0) return true;
  if (!state.test.results[id] || (stat?.misses ?? 0) > 0 || state.flags.includes(id)) return false;
  return getRetested(state)[id] ?? state.test.results[id].isCorrect;
}

/** 아는 것 가운데 다시 볼 때가 된 문법. 오래 안 본 것부터 */
export function getFadingIds(state: JsTest, ids: string[], dateKey: string): string[] {
  return ids
    .filter((id) => state.stats[id] && isKnown(state, id) && getDueOn(state.stats[id]) <= dateKey)
    .sort((a, b) => getDueOn(state.stats[a]).localeCompare(getDueOn(state.stats[b])));
}

/** 잊을 때가 된 문법만 새 문제로 다시 본다 */
export function startReview(state: JsTest, ids: string[]): JsTest {
  const picked = ids.slice(0, REVIEW_COUNT);
  return picked.length > 0 ? { ...state, review: createRun(picked, Object.fromEntries(picked.map((id) => [id, createVariant(state.stats[id]?.variant)]))) } : state;
}

/** 오늘 몸풀기로 풀 문제. 볼 때가 된 것 중 자주 틀린 것부터, 모자라면 오래된 것으로 채운다 */
export function pickWarmupIds({ stats }: Pick<JsTest, "stats">, ids: string[], dateKey: string): string[] {
  const ranked = ids.map((id) => {
    const stat = stats[id] ?? { streak: 0, seenOn: "2000-01-01" };
    const { streak, seenOn, isChecking = false } = stat;
    const dueOn = getDueOn(stat);
    return { id, isDue: dueOn <= dateKey, streak, seenOn, isChecking };
  });
  return ranked
    .sort((a, b) => Number(b.isDue) - Number(a.isDue) || (a.isDue ? Number(b.isChecking) - Number(a.isChecking) : 0) || (a.isDue ? a.streak - b.streak : 0) || a.seenOn.localeCompare(b.seenOn))
    .slice(0, WARMUP_COUNT)
    .map(({ id }) => id);
}

/** 어제까지 집중 훈련을 마쳐 오늘 확인할 문법 */
export function getCheckIds({ stats }: Pick<JsTest, "stats">, dateKey: string): string[] {
  return Object.keys(stats).filter((id) => stats[id].isChecking && stats[id].seenOn < dateKey);
}

/** 오늘 몸풀기를 연다. 이미 열었으면 이어서 한다. 집중 훈련이 있는 날에는 확인할 것만 푼다 */
export function openWarmup(state: JsTest, ids: string[], dateKey: string): JsTest {
  if (state.warmup?.dateKey === dateKey) return state;
  const picked = getFocusIds(state).length > 0 ? getCheckIds(state, dateKey) : pickWarmupIds(state, ids, dateKey);
  if (picked.length === 0) return state;
  const variants = Object.fromEntries(picked.map((id) => [id, createVariant(state.stats[id]?.variant)] as const));
  return { ...state, warmup: { ...createRun(picked, variants), dateKey } };
}

/** 집중 훈련을 할 문법. 나중에 다시 보려고 표시한 것, 많이 틀린 것 순서. 훈련하고 확인을 기다리는 것은 뺀다 */
export function getFocusIds({ stats, hardIds = [] }: Pick<JsTest, "stats" | "hardIds">): string[] {
  const isHard = (id: string) => hardIds.includes(id) && !stats[id].isChecking;
  return Object.keys(stats)
    .filter((id) => isHard(id) || (stats[id].misses ?? 0) >= FOCUS_MISSES)
    .sort((a, b) => Number(isHard(b)) - Number(isHard(a)) || (stats[b].misses ?? 0) - (stats[a].misses ?? 0) || stats[a].seenOn.localeCompare(stats[b].seenOn));
}

export const getFocusDoneCount = ({ focusDone }: Pick<JsTest, "focusDone">, dateKey: string) => (focusDone?.dateKey === dateKey ? focusDone.count : 0);

export function startFocus(state: JsTest, id: string): JsTest {
  if (state.focus?.id === id) return state;
  return { ...state, focus: { id, phase: "copy", streak: 0, variant: createVariant(state.stats[id]?.variant) } };
}

/** 유형 하나를 훈련할 때 할 문법. 아직 모르는 것만 하고, 그런 것이 없으면 그 유형을 모두 복습한다 */
export function getTopicFocusIds(state: JsTest, ids: string[], topic: number): { ids: string[]; isReview: boolean } {
  const all = ids.filter((id) => getTopicOf(id) === topic);
  const left = all.filter((id) => !isKnown(state, id));
  return left.length > 0 ? { ids: left, isReview: false } : { ids: all, isReview: true };
}

/** 유형 하나의 문법을 이어서 훈련한다 */
export function startTopicFocus(state: JsTest, ids: string[]): JsTest {
  if (ids.length === 0) return state;
  return { ...state, focus: { ...startFocus({ ...state, focus: null }, ids[0]).focus!, queue: ids } };
}

/** 집중 훈련에서 한 번 답한 결과. 문제를 틀리면 이어서 맞힌 횟수를 0부터 다시 센다 */
export function answerFocus(state: JsTest, isCorrect: boolean, dateKey: string): JsTest {
  const { focus } = state;
  if (!focus) return state;
  const move = (patch: Partial<JsFocus>): JsTest => ({ ...state, focus: { ...focus, ...patch } });
  if (focus.phase !== "solve") return isCorrect ? move({ phase: focus.phase === "copy" ? "recall" : "solve" }) : state;

  const streak = isCorrect ? focus.streak + 1 : 0;
  if (streak < FOCUS_STREAK) return move({ streak, variant: createVariant(focus.variant) });
  // 다음 날 맞히면 끝나고, 틀리면 바로 다시 집중 훈련을 하게 한 번 틀린 것으로 남긴다
  const stat = { streak: 1, seenOn: dateKey, variant: focus.variant, misses: FOCUS_MISSES - 1, isChecking: true };
  const queue = focus.queue ?? [];
  const nextId = queue[queue.indexOf(focus.id) + 1];
  const done: JsTest = { ...state, focus: null, focusDone: { dateKey, count: getFocusDoneCount(state, dateKey) + 1 }, stats: { ...state.stats, [focus.id]: stat } };
  return nextId ? { ...done, focus: { ...startFocus(done, nextId).focus!, queue } } : done;
}
