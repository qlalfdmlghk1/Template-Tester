import { addDaysToDateKey } from "@/shared/lib/date";
import { AICE_ITEMS, AICE_TOPICS, getAiceItem } from "./items";

/** 하루에 새로 외울 코드 수 */
export const AICE_PER_DAY = 3;
/** 하루에 다시 볼 코드 수 */
const REVIEW_PER_DAY = 4;
/** 이어서 맞힌 횟수마다 다시 볼 때까지의 날 수 */
const INTERVALS = [1, 5, 12, 25];

export interface AiceCard {
  /** 처음 안 보고 쓴 날 */
  firstOn: string;
  /** 마지막으로 안 보고 쓴 날 */
  lastOn: string;
  /** 날을 바꿔 이어서 맞힌 횟수 */
  streak: number;
}

/** AICE 코드 외우기 기록. 계정마다 하나 */
export interface AiceStudy {
  cards: Record<string, AiceCard>;
  /** 날마다 안 보고 쓴 코드 */
  log: Record<string, string[]>;
  /** 시험을 접수했는지 */
  isRegistered?: boolean;
}

export const EMPTY_AICE: AiceStudy = { cards: {}, log: {} };

export const getWrittenCount = (state: AiceStudy | null, dateKey: string) => state?.log[dateKey]?.length ?? 0;

export const getLearnedCount = (state: AiceStudy | null) => AICE_ITEMS.filter(({ id }) => state?.cards[id]).length;

function getDueOn({ lastOn, streak }: AiceCard): string {
  return addDaysToDateKey(lastOn, INTERVALS[Math.min(Math.max(streak, 1), INTERVALS.length) - 1]);
}

/** 잊을 때가 된 코드. 오래된 것부터 */
export function getDueIds(state: AiceStudy | null, todayKey: string): string[] {
  return AICE_ITEMS.flatMap(({ id }) => {
    const card = state?.cards[id];
    return card && getDueOn(card) <= todayKey ? [{ id, dueOn: getDueOn(card) }] : [];
  })
    .sort((a, b) => a.dueOn.localeCompare(b.dueOn))
    .map(({ id }) => id);
}

/** 오늘 남은 것. 잊을 때가 된 것을 먼저 다시 쓰고, 새 코드를 외운다. extra는 더 하겠다고 한 새 코드 수 */
export function getTodayIds(state: AiceStudy | null, todayKey: string, extra = 0): string[] {
  const written = (state?.log[todayKey] ?? []).filter((id) => state?.cards[id]);
  const learnedToday = written.filter((id) => state!.cards[id].firstOn === todayKey).length;
  const reviewedToday = written.length - learnedToday;
  const due = getDueIds(state, todayKey).slice(0, Math.max(0, REVIEW_PER_DAY - reviewedToday));
  const fresh = AICE_ITEMS.filter(({ id }) => !state?.cards[id]).slice(0, Math.max(0, AICE_PER_DAY + extra - learnedToday));
  return [...due, ...fresh.map(({ id }) => id)];
}

/** 안 보고 써서 맞혔다. 같은 날 여러 번 맞혀도 한 번으로 친다 */
export function writeCard(state: AiceStudy, id: string, dateKey: string): AiceStudy {
  const written = state.log[dateKey] ?? [];
  if (written.includes(id)) return state;
  const before = state.cards[id];
  const card: AiceCard = { firstOn: before?.firstOn ?? dateKey, lastOn: dateKey, streak: (before?.streak ?? 0) + 1 };
  return { ...state, cards: { ...state.cards, [id]: card }, log: { ...state.log, [dateKey]: [...written, id] } };
}

/** 외웠던 코드를 틀렸다. 다시 처음부터 자주 본다 */
export function missCard(state: AiceStudy, id: string, dateKey: string): AiceStudy {
  const card = state.cards[id];
  if (!card || card.streak === 0 || card.lastOn === dateKey) return state;
  return { ...state, cards: { ...state.cards, [id]: { ...card, streak: 0 } } };
}

/** 그날 할 것을 짧게. "머신러닝 모델 3개". 다 외워 복습만 남았으면 "복습 4개", 할 것이 없으면 null */
export function getAiceDetail(state: AiceStudy | null, todayKey: string): string | null {
  const ids = [...new Set([...(state?.log[todayKey] ?? []), ...getTodayIds(state, todayKey)])];
  const isFresh = (id: string) => !state?.cards[id] || state.cards[id].firstOn === todayKey;
  // 더 외워도 그날 하기로 한 수는 그대로 둔다
  const fresh = ids.filter(isFresh).slice(0, AICE_PER_DAY);
  const count = fresh.length + Math.min(REVIEW_PER_DAY, ids.filter((id) => !isFresh(id)).length);
  if (count === 0) return null;
  const topics = [...new Set(fresh.map((id) => AICE_TOPICS[getAiceItem(id).topic]))];
  return `${topics.length > 0 ? topics.join(", ") : "복습"} ${count}개`;
}

/** 주제마다 외운 수 */
export function getTopicProgress(state: AiceStudy | null): { name: string; done: number; total: number }[] {
  return AICE_TOPICS.map((name, topic) => {
    const items = AICE_ITEMS.filter((item) => item.topic === topic);
    return { name, done: items.filter(({ id }) => state?.cards[id]).length, total: items.length };
  });
}
