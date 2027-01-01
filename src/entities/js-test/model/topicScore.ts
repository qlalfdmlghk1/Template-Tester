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
const PICK_COUNT = 3;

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

export interface WeakTopic {
  topic: number;
  name: string;
  /** 시험이나 훈련에서 맞힌 수 */
  done: number;
  total: number;
}

/** 먼저 보완할 유형. 훈련에서 맞힌 것도 쳐서, 보완하고 나면 다음으로 약한 유형이 올라온다 */
export function pickWeakTopics(state: JsTest, ids: string[]): WeakTopic[] {
  const skills = getItemSkills(state, ids).filter(({ skill }) => skill !== "unsolved");
  return JS_TOPICS.map((name, topic) => {
    const items = skills.filter((item) => item.topic === topic);
    return { topic, name, done: items.filter(({ skill }) => skill !== "wrong").length, total: items.length };
  })
    .filter(({ done, total }) => done < total)
    .sort((a, b) => a.done / a.total - b.done / b.total || b.total - b.done - (a.total - a.done))
    .slice(0, PICK_COUNT);
}
