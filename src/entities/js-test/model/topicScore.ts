import { getRetested } from "./jsTest";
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
  /** 지금 실력. 문제마다 가장 최근 재시험만 센다 */
  retest: TopicCount;
}

/** 이보다 적은 유형만 풀었으면 도형이 되지 않아 점만 찍는다 */
export const MIN_SHAPE_TOPICS = 3;
const PICK_COUNT = 2;

/** 맞힌 비율(%). 한 문제도 안 풀었으면 null */
export const getRate = ({ correct, solved }: TopicCount): number | null => (solved > 0 ? Math.round((correct / solved) * 100) : null);

/** 유형마다 진단과 재시험에서 맞힌 수와 푼 수. 약점 노트의 체크는 답을 보고 쓴 것이라 세지 않는다 */
export function getTopicScores(state: JsTest): TopicScore[] {
  const tested = Object.fromEntries(state.test.ids.flatMap((id) => (state.test.results[id] ? [[id, state.test.results[id].isCorrect] as const] : [])));
  const retested = getRetested(state);
  const count = (results: Record<string, boolean>, topic: number): TopicCount => {
    const ids = Object.keys(results).filter((id) => getTopicOf(id) === topic);
    return { correct: ids.filter((id) => results[id]).length, solved: ids.length };
  };
  return JS_TOPICS.map((name, topic) => ({ topic, name, test: count(tested, topic), retest: count(retested, topic) }));
}

/** 맞힘, 틀렸지만 훈련에서 맞힘, 아직 못 맞힘, 안 풂 */
export type ItemSkill = "correct" | "trained" | "wrong" | "unsolved";

/** 문법 하나하나가 지금 어디까지 왔는지. 가장 최근 시험이 먼저고, 틀린 것은 그 뒤 훈련에서 맞혔는지 본다 */
export function getItemSkills(state: JsTest, ids: string[]): { id: string; topic: number; skill: ItemSkill }[] {
  const retested = getRetested(state);
  return ids.map((id) => {
    const isCorrect = retested[id] ?? state.test.results[id]?.isCorrect;
    const wrong: ItemSkill = (state.stats[id]?.streak ?? 0) > 0 ? "trained" : "wrong";
    return { id, topic: getTopicOf(id), skill: isCorrect === undefined ? "unsolved" : isCorrect ? "correct" : wrong };
  });
}

export interface TopicPick {
  topic: number;
  name: string;
  rate: number;
}

/** 강점과 약점. 재시험을 푼 유형은 재시험, 아니면 진단으로 고른다. 다 맞힌 유형은 약점이 아니다 */
export function pickTopics(scores: TopicScore[]): { strong: TopicPick[]; weak: TopicPick[] } {
  const rated = scores
    .map(({ topic, name, test, retest }) => ({ topic, name, count: retest.solved > 0 ? retest : test }))
    .filter(({ count }) => count.solved > 0)
    .map(({ topic, name, count }) => ({ topic, name, rate: getRate(count)!, solved: count.solved, missed: count.solved - count.correct }));
  const toPick = ({ topic, name, rate }: TopicPick): TopicPick => ({ topic, name, rate });
  const weak = rated
    .filter(({ missed }) => missed > 0)
    .sort((a, b) => a.rate - b.rate || b.missed - a.missed)
    .slice(0, PICK_COUNT);
  const strong = rated
    .filter(({ topic, rate }) => rate > 0 && !weak.some((each) => each.topic === topic))
    .sort((a, b) => b.rate - a.rate || b.solved - a.solved)
    .slice(0, PICK_COUNT);
  return { strong: strong.map(toPick), weak: weak.map(toPick) };
}
