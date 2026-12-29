import type { Company } from "./company.type";

export const INTERVIEW_ROUNDS = ["1차 면접", "2차 면접", "최종 면접", "기타"] as const;

export type InterviewRound = (typeof INTERVIEW_ROUNDS)[number];

export interface InterviewQuestion {
  id: string;
  question: string;
  /** 그때 내가 한 답 */
  answer: string;
  /** Daily에서 다시 연습할 질문인지 */
  isPracticing: boolean;
}

/** 면접 한 번의 후기 — 기업 문서 안에 함께 저장한다 */
export interface InterviewReview {
  id: string;
  /** YYYY-MM-DD */
  dateKey: string;
  round: InterviewRound;
  questions: InterviewQuestion[];
  /** 아쉬웠던 점 */
  regret: string;
}

/** Daily에서 연습할 질문 */
export interface PracticeQuestion {
  id: string;
  question: string;
  companyId: string;
  companyName: string;
}

export function createInterviewQuestion(): InterviewQuestion {
  return { id: crypto.randomUUID(), question: "", answer: "", isPracticing: false };
}

export function createInterviewReview(dateKey: string): InterviewReview {
  return { id: crypto.randomUUID(), dateKey, round: "1차 면접", questions: [createInterviewQuestion()], regret: "" };
}

/** 저장 전에 앞뒤 빈칸과 질문 없는 칸을 정리한다. 남는 내용이 없으면 null */
export function cleanInterviewReview(review: InterviewReview): InterviewReview | null {
  const questions = review.questions
    .map((item) => ({ ...item, question: item.question.trim(), answer: item.answer.trim() }))
    .filter((item) => item.question);
  const regret = review.regret.trim();
  return questions.length > 0 || regret ? { ...review, questions, regret } : null;
}

/** 같은 후기는 바꾸고 새 후기는 더해 최근 면접부터 늘어놓는다 */
export function upsertInterview(reviews: InterviewReview[], review: InterviewReview): InterviewReview[] {
  return [...reviews.filter((item) => item.id !== review.id), review].sort((a, b) => b.dateKey.localeCompare(a.dateKey));
}

/** 가장 가까운 면접. 오늘 면접까지 넣고, 지난 것은 뺀다 */
export function getUpcomingInterview(companies: Pick<Company, "name" | "nextInterviewOn">[], todayKey: string): { companyName: string; dateKey: string } | null {
  const upcoming = companies.flatMap(({ name, nextInterviewOn }) => (nextInterviewOn && nextInterviewOn >= todayKey ? [{ companyName: name, dateKey: nextInterviewOn }] : []));
  return upcoming.sort((a, b) => a.dateKey.localeCompare(b.dateKey))[0] ?? null;
}

/** 모든 기업에서 다시 연습할 질문을 최근 면접부터 모은다 */
export function getPracticeQuestions(companies: Pick<Company, "id" | "name" | "interviews">[]): PracticeQuestion[] {
  return companies
    .flatMap((company) => (company.interviews ?? []).map((review) => ({ company, review })))
    .sort((a, b) => b.review.dateKey.localeCompare(a.review.dateKey))
    .flatMap(({ company, review }) =>
      review.questions
        .filter((item) => item.isPracticing)
        .map((item) => ({ id: item.id, question: item.question, companyId: company.id, companyName: company.name })),
    );
}
