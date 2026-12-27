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

/** 이동하는 날마다 질문을 하나씩 놓는다. 본 것은 본 날에 두고, 못 본 것은 남은 날로 넘긴다 */
export function getCommuteQuestions({ week, days, todayKey, answers, weekly }: CommuteSource): Map<string, CommuteQuestion[]> {
  const byDate = new Map<string, CommuteQuestion[]>();
  const add = (dateKey: string, item: CommuteQuestion) => byDate.set(dateKey, [...(byDate.get(dateKey) ?? []), item]);

  const doneIds = new Set<string>();
  answers.forEach(({ id, question, reviewedOn }) => {
    if (!reviewedOn || !week.includes(reviewedOn)) return;
    doneIds.add(id);
    add(reviewedOn, { id, question, isDone: true });
  });

  const thisMonday = getWeek(todayKey)[0];
  if (week[0] < thisMonday) return byDate;
  const isAhead = week[0] > thisMonday;
  const waiting = weekly.filter(({ id }) => isAhead || !doneIds.has(id));

  const open = week.filter((dateKey) => dateKey >= todayKey && getWeekday(dateKey) % 6 !== 0 && hasCommute(dateKey, days));
  // 오늘 하나를 봤으면 나머지는 다음 날부터 본다
  const later = open.filter((dateKey) => !byDate.has(dateKey));
  const slots = later.length > 0 ? later : open;
  if (slots.length === 0) return byDate;
  waiting.forEach(({ id, question }, index) => add(slots[index % slots.length], { id, question: isAhead ? null : question, isDone: false }));
  return byDate;
}
