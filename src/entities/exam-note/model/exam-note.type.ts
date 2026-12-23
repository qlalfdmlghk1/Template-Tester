/** 틀려서 남긴 문제인지, 맞혔지만 헷갈려서 남긴 문제인지 */
export type ExamNoteReason = "wrong" | "confused";

export type ExamQuestionType = "choice" | "short";

export interface ExamTopicScore {
  name: string;
  correct: number;
  total: number;
}

/** 시험 1회 응시 기록 */
export interface ExamRecord {
  id: string;
  userId: string;
  title: string;
  correct: number;
  total: number;
  durationSec: number | null;
  topics: ExamTopicScore[];
  /** 응시 시각 (epoch ms) */
  takenAt: number;
}

/** 시험지에서 가져온 문제 본문. 강조는 `**문구**`로 적는다 */
export interface ExamQuestion {
  topic: string;
  type: ExamQuestionType;
  question: string;
  /** type이 choice일 때만 채워진다 */
  choices: string[];
  /** 정답 글. choice면 choices 중 하나와 같다 */
  answer: string;
  /** 단답형에서 정답으로 인정할 정규식 문자열 (normalizeAnswer를 거친 답과 비교) */
  accept: string[];
  explanation: string;
  myAnswer: string;
  reason: ExamNoteReason;
}

/** 다시 풀 문제. 문제 글이 같으면 같은 문서라 재응시해도 쌓이지 않는다 */
export interface ExamNote extends ExamQuestion {
  id: string;
  userId: string;
  examId: string;
  examTitle: string;
  easeFactor: number;
  interval: number;
  repetitions: number;
  /** 다음에 풀 날 (KST YYYY-MM-DD) */
  nextReviewDate: string;
  createdAt: number;
}

export type ExamNoteReview = Pick<ExamNote, "easeFactor" | "interval" | "repetitions" | "nextReviewDate">;

/** 붙여 넣은 결과를 해석한 값 */
export interface ExamImport {
  title: string;
  correct: number;
  total: number;
  durationSec: number | null;
  topics: ExamTopicScore[];
  takenAt: number;
  questions: ExamQuestion[];
}
