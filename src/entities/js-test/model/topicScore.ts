import { getFadingIds, isKnown } from "./jsTest";
import { JS_TOPICS, getTopicOf } from "./topics";
import type { JsTest } from "./js-test.type";

export interface TopicCount {
  correct: number;
  /** 푼 수. 안 푼 문제는 세지 않는다 */
  solved: number;
}

export interface TopicScore {
  topic: number;
  name: string;
  /** 처음 실력 */
  test: TopicCount;
  /** 지금 실력. 문제마다 시험과 훈련에서 마지막으로 푼 것을 센다 */
  now: TopicCount;
}

/** 이보다 적은 유형만 풀었으면 도형이 되지 않아 점만 찍는다 */
export const MIN_SHAPE_TOPICS = 3;
const PICK_COUNT = 3;
/** 모든 유형을 늘 이만큼은 알고 있는 것이 목표다 */
export const GOAL_RATE = 0.8;

/** 맞힌 비율(%). 한 문제도 안 풀었으면 null */
export const getRate = ({ correct, solved }: TopicCount): number | null => (solved > 0 ? Math.round((correct / solved) * 100) : null);

/** 유형마다 진단 때와 지금 맞힌 수와 푼 수. 약점 노트의 체크는 답을 보고 쓴 것이라 세지 않는다 */
export function getTopicScores(state: JsTest): TopicScore[] {
  const tested = Object.fromEntries(state.test.ids.flatMap((id) => (state.test.results[id] ? [[id, state.test.results[id].isCorrect] as const] : [])));
  const current = Object.fromEntries(Object.keys(tested).map((id) => [id, isKnown(state, id)]));
  const count = (results: Record<string, boolean>, topic: number): TopicCount => {
    const ids = Object.keys(results).filter((id) => getTopicOf(id) === topic);
    return { correct: ids.filter((id) => results[id]).length, solved: ids.length };
  };
  return JS_TOPICS.map((name, topic) => ({ topic, name, test: count(tested, topic), now: count(current, topic) }));
}

/** 앎, 알지만 다시 볼 때가 됨, 아직 모름, 안 풂 */
export type ItemSkill = "known" | "fading" | "wrong" | "unsolved";

/** 문법 하나하나가 지금 어떤지. 다시 볼 때가 되면 흐려지고, 나중에 틀리면 도로 모르는 것이 된다 */
export function getItemSkills(state: JsTest, ids: string[], dateKey: string): { id: string; topic: number; skill: ItemSkill }[] {
  const fading = new Set(getFadingIds(state, ids, dateKey));
  return ids.map((id) => {
    const known: ItemSkill = fading.has(id) ? "fading" : "known";
    return { id, topic: getTopicOf(id), skill: isKnown(state, id) ? known : state.test.results[id] ? "wrong" : "unsolved" };
  });
}

export interface WeakTopic {
  topic: number;
  name: string;
  /** 목표까지 더 맞혀야 하는 수 */
  left: number;
}

/** 목표에 닿았는지. 한 문제도 안 풀었으면 아니다 */
export const isGoalMet = ({ correct, solved }: TopicCount) => solved > 0 && correct >= Math.ceil(solved * GOAL_RATE);

/** 먼저 보완할 유형. 목표에 못 미친 것 중 낮은 것부터이고, 보완하면 다음으로 약한 유형이 올라온다 */
export function pickWeakTopics(scores: TopicScore[]): WeakTopic[] {
  return scores
    .filter(({ now }) => now.solved > 0 && !isGoalMet(now))
    .map(({ topic, name, now }) => ({ topic, name, rate: now.correct / now.solved, left: Math.ceil(now.solved * GOAL_RATE) - now.correct }))
    .sort((a, b) => a.rate - b.rate || b.left - a.left)
    .slice(0, PICK_COUNT)
    .map(({ topic, name, left }) => ({ topic, name, left }));
}
