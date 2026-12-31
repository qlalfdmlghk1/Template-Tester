export const ANSWER_CATEGORIES = ["인성", "경험", "직무", "기술"] as const;

export type AnswerCategory = (typeof ANSWER_CATEGORIES)[number];

/** 연습해 보고 매긴 결과. 고칠 답변은 한 주 뒤 먼저 나온다 */
export type AnswerResult = "good" | "fix";

/** 레포에 적힌 질문과 답변 */
export interface InterviewAnswerInput {
  id: string;
  category: AnswerCategory;
  question: string;
  /** 아직 없으면 빈 글자 */
  answer: string;
  /** 말할 때 조심할 점, 키워드 */
  note: string;
  /** 실제 면접에서 막혔던 질문 */
  isMissed: boolean;
  /** 먼저 연습할 질문 */
  isCore: boolean;
  /** 회사마다 달라지는 답변. 면접이 잡히면 연습한다 */
  isPerCompany?: boolean;
  /** 실제 면접에 나온 회사. 회사를 모르면 빈 글자, 나온 적이 없으면 null */
  askedBy?: string | null;
}

export interface InterviewAnswer extends InterviewAnswerInput {
  userId: string;
  /** 레포에 적힌 순서 */
  order: number;
  /** 마지막으로 고치기 전 답변 */
  previousAnswer: string;
  /** YYYY-MM-DD. 아직 연습하지 않았으면 null */
  practicedOn: string | null;
  result: AnswerResult | null;
  /** 평일에 마지막으로 읽어 본 날. YYYY-MM-DD */
  reviewedOn?: string | null;
  /** 앱에서 고치고 아직 레포에 보내지 못했는지 */
  isUnsynced?: boolean;
}

export type InterviewAnswerPatch = Partial<Pick<InterviewAnswer, "answer" | "previousAnswer" | "practicedOn" | "result" | "reviewedOn" | "isUnsynced">>;
