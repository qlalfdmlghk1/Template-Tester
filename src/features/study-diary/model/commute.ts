import { getWeek, getWeekday } from "@/shared/lib/date";
import type { StudyDay } from "@/entities/study-day/model/study-day.type";
import { getAvailability, getHomeAt, isFreeDay } from "./routine";

/** 이동할 때 볼 면접 질문 */
export interface CommuteQuestion {
  id: string;
  /** 다음 주 질문은 그 주가 되어야 정해져 null */
  question: string | null;
  isDone: boolean;
}

interface CommuteSource {
  week: string[];
  days: ReadonlyMap<string, StudyDay>;
  todayKey: string;
  /** 모든 답변. 그 주에 본 것을 찾는다 */
  answers: { id: string; question: string; reviewedOn?: string | null }[];
  /** 이번 주에 볼 질문 */
  weekly: { id: string; question: string }[];
}

/** 이동하는 날인지. 주말·휴일·쉬는 날은 아니고, 약속 때문에 늦게 와서 쉬는 날은 이동한다 */
function hasCommute(dateKey: string, days: ReadonlyMap<string, StudyDay>): boolean {
  if (isFreeDay(dateKey, days.get(dateKey))) return false;
  return getAvailability(dateKey, days) !== "off" || getHomeAt(dateKey, days) !== null;
}

/** 이동하는 날마다 질문을 나눠 놓는다. 본 것은 본 날에 두고, 못 본 것은 남은 날로 넘긴다 */
export function getCommuteQuestions({ week, days, todayKey, answers, weekly }: CommuteSource): Map<string, CommuteQuestion[]> {
  const byDate = new Map<string, CommuteQuestion[]>();
  const add = (dateKey: string, item: CommuteQuestion) => byDate.set(dateKey, [...(byDate.get(dateKey) ?? []), item]);

  const doneOn = new Map<string, string>();
  answers.forEach(({ id, question, reviewedOn }) => {
    if (!reviewedOn || !week.includes(reviewedOn)) return;
    doneOn.set(id, reviewedOn);
    add(reviewedOn, { id, question, isDone: true });
  });

  const thisMonday = getWeek(todayKey)[0];
  if (week[0] < thisMonday) return byDate;
  const isAhead = week[0] > thisMonday;

  const open = week.filter((dateKey) => dateKey >= todayKey && getWeekday(dateKey) % 6 !== 0 && hasCommute(dateKey, days));
  if (open.length === 0) return byDate;
  const put = (dateKey: string, { id, question }: CommuteSource["weekly"][number]) => add(dateKey, { id, question: isAhead ? null : question, isDone: false });

  // 오늘 본 것도 넣고 나눠서, 하나 볼 때마다 오늘 볼 수가 바뀌지 않게 한다
  const isOpenToday = open[0] === todayKey;
  const pool = weekly.filter(({ id }) => isAhead || !doneOn.has(id) || (isOpenToday && doneOn.get(id) === todayKey));
  const groups = open.map((_, order) => pool.filter((_, index) => index % open.length === order));
  const doneToday = [...doneOn.values()].filter((dateKey) => dateKey === todayKey).length;
  const overflow = groups.flatMap((group, order) => {
    const waiting = group.filter(({ id }) => isAhead || !doneOn.has(id));
    const count = isOpenToday && order === 0 ? Math.max(0, group.length - doneToday) : waiting.length;
    waiting.slice(0, count).forEach((item) => put(open[order], item));
    return waiting.slice(count);
  });
  // 오늘 볼 만큼 다른 것을 봤으면, 남은 것은 다음 날부터 본다
  const later = open.length > 1 ? open.slice(1) : open;
  overflow.forEach((item, index) => put(later[index % later.length], item));
  return byDate;
}

/** 이번 주에 읽은 수와, 오늘까지 읽을 수. 뒤에 볼 날이 정해진 것은 빼고 센다 */
export function getReviewTarget(commute: ReadonlyMap<string, CommuteQuestion[]>, todayKey: string, total: number): number {
  const ahead = [...commute].filter(([dateKey]) => dateKey > todayKey).flatMap(([, items]) => items.filter(({ isDone }) => !isDone));
  return Math.max(0, total - ahead.length);
}
