import { getWeek } from "@/shared/lib/date";
import { parseHighlights } from "@/entities/interview-answer/model/highlight";
import { ANSWER_CATEGORIES } from "@/entities/interview-answer/model/interview-answer.type";
import type { AnswerCategory, InterviewAnswer, InterviewAnswerPatch } from "@/entities/interview-answer/model/interview-answer.type";

/** 한 주에 연습할 질문 수. 토요일과 일요일에 두 개씩 */
const WEEKLY_COUNT = 4;
/** 그중 지난번에 고쳐서 다시 볼 것. 나머지는 새 질문을 한다 */
const WEEKLY_FIXES = 2;
/** 비교한 뒤 더 말해 볼 횟수 */
export const REPEAT_COUNT = 3;
/** 1분에 말하는 글자 수 (빈칸 제외) */
const LETTERS_PER_MINUTE = 330;

const getMonday = (dateKey: string) => getWeek(dateKey)[0];

/** 이 주부터는 면접이 없어도 회사별로 적어 둔 답변을 한 번 연습한다. 지원하자마자 잡히는 면접에 대비한다 */
const APPLY_PREP_FROM = "2027-02-15";

/** 면접이 잡혀야 연습할 답변인지 */
export function isOnHold({ isPerCompany, answer, practicedOn }: InterviewAnswer, todayKey: string, hasInterview: boolean): boolean {
  if (!isPerCompany || hasInterview) return false;
  const isDue = todayKey >= APPLY_PREP_FROM && answer.startsWith("### ") && (practicedOn === null || practicedOn >= getMonday(todayKey));
  return !isDue;
}

/** 분야마다 몇 번째 질문인지. 연습해도 바뀌지 않아 주중에 순서가 그대로다 */
function getTurns(answers: InterviewAnswer[]): Map<string, number> {
  const counts = new Map<string, number>();
  const turns = new Map<string, number>();
  [...answers].sort((a, b) => a.order - b.order).forEach(({ id, category, isCore, isPerCompany }) => {
    const group = `${category}-${isCore}-${Boolean(isPerCompany)}`;
    turns.set(id, counts.get(group) ?? 0);
    counts.set(group, (counts.get(group) ?? 0) + 1);
  });
  return turns;
}

/**
 * 연습할 순서. 면접이 잡혔으면 회사별 답변 → 지난주까지 고친 것 둘 → 핵심 질문 → 답변이 있는 것 → 없는 것 → 연습한 지 오래된 것.
 * 같은 순서끼리는 분야를 돌아가며 하나씩 낸다. 주중에는 바뀌지 않는다
 */
export function getPracticeQueue(answers: InterviewAnswer[], todayKey: string, hasInterview = false): InterviewAnswer[] {
  const monday = getMonday(todayKey);
  const turns = getTurns(answers);
  const rank = ({ practicedOn, isCore, answer }: InterviewAnswer) => (practicedOn !== null ? 3 : isCore ? 0 : answer ? 1 : 2);
  const waiting = answers
    .filter((item) => (item.practicedOn === null || item.practicedOn < monday) && !isOnHold(item, todayKey, hasInterview))
    .sort(
      (a, b) =>
        rank(a) - rank(b) ||
        (a.practicedOn ?? "").localeCompare(b.practicedOn ?? "") ||
        turns.get(a.id)! - turns.get(b.id)! ||
        ANSWER_CATEGORIES.indexOf(a.category) - ANSWER_CATEGORIES.indexOf(b.category) ||
        a.order - b.order,
    );
  // 면접이 잡혔거나 지원할 때가 되면 회사별 답변이 맨 앞이다. 연습했어도 회사가 바뀌면 다시 본다
  const perCompany = waiting.filter((item) => item.isPerCompany);
  const rest = waiting.filter((item) => !item.isPerCompany);
  const fixes = rest.filter((item) => item.result === "fix").slice(0, WEEKLY_FIXES);
  return [...perCompany, ...fixes, ...rest.filter((item) => !fixes.includes(item))];
}

/** 이번 주 질문. 주말에 이미 연습한 것도 남겨 둔다 */
export function getWeeklyAnswers(answers: InterviewAnswer[], todayKey: string, hasInterview = false): InterviewAnswer[] {
  const monday = getMonday(todayKey);
  const practiced = answers.filter((item) => item.practicedOn !== null && item.practicedOn >= monday);
  return [...practiced, ...getPracticeQueue(answers, todayKey, hasInterview)].slice(0, Math.max(WEEKLY_COUNT, practiced.length));
}

export function isReviewed({ reviewedOn }: InterviewAnswer, todayKey: string): boolean {
  return Boolean(reviewedOn && reviewedOn >= getMonday(todayKey));
}

/** 이번 주에 읽은 수와 읽을 수 */
export function getReviewProgress(answers: InterviewAnswer[], todayKey: string, hasInterview = false) {
  const weekly = getWeeklyAnswers(answers, todayKey, hasInterview);
  const reviewed = weekly.filter((item) => isReviewed(item, todayKey)).length;
  return { reviewed, total: weekly.length };
}

/** 소리 내어 말할 때 걸리는 초. 5초 단위 */
export function getSpeakingSeconds(answer: string): number {
  return Math.round(((answer.replace(/\s/g, "").length / LETTERS_PER_MINUTE) * 60) / 5) * 5;
}

/** "1분 20초"처럼 읽는 길이 */
export function formatSeconds(seconds: number): string {
  const [minute, rest] = [Math.floor(seconds / 60), seconds % 60];
  return [minute > 0 && `${minute}분`, rest > 0 && `${rest}초`].filter(Boolean).join(" ") || "0초";
}

/** 고친 답변을 저장할 모양으로. 바뀌지 않았으면 비우고, 바뀌었으면 앞의 답변을 남긴다 */
export function getEditPatch(item: InterviewAnswer, answer: string): InterviewAnswerPatch {
  const next = answer.trim();
  if (next === item.answer) return {};
  // 형광펜만 바꾼 것은 답변을 고친 것이 아니라서 앞의 답변을 밀어내지 않는다
  return parseHighlights(next).text === parseHighlights(item.answer).text ? { answer: next } : { answer: next, previousAnswer: item.answer };
}

interface AnswerFilter {
  keyword: string;
  category: AnswerCategory | null;
  isEmptyOnly: boolean;
  /** 실제 면접에 나온 것만 */
  isAskedOnly?: boolean;
}

export const getAskedLabel = (askedBy: string) => (askedBy ? `기출 ${askedBy}` : "기출");

const normalize = (text: string) => text.toLowerCase().replace(/\s/g, "");

/** 질문이나 답변에 검색어가 있는 것만. 질문에 있는 것 → 핵심 질문 → 레포에 적힌 순서. 띄어쓰기는 따지지 않는다 */
export function filterAnswers(answers: InterviewAnswer[], { keyword, category, isEmptyOnly, isAskedOnly }: AnswerFilter): InterviewAnswer[] {
  const word = normalize(keyword);
  const inQuestion = (item: InterviewAnswer) => normalize(item.question).includes(word);
  return answers
    .filter((item) => (!category || item.category === category) && (!isEmptyOnly || !item.answer) && (!isAskedOnly || typeof item.askedBy === "string") && (inQuestion(item) || normalize(`${item.askedBy ?? ""}\n${parseHighlights(item.answer).text}`).includes(word)))
    .sort((a, b) => Number(inQuestion(b)) - Number(inQuestion(a)) || Number(b.isCore) - Number(a.isCore) || a.order - b.order);
}
