import type { ExamQuestion } from "./exam-note.type";

/** 띄어쓰기·기호·대소문자 차이를 지운다. 시험지의 채점 기준과 같다 */
export function normalizeAnswer(answer: string): string {
  return answer.toLowerCase().replace(/[\s\-_.()·,/'"]/g, "");
}

export function isCorrectAnswer(question: Pick<ExamQuestion, "type" | "answer" | "accept">, answer: string): boolean {
  if (question.type === "choice") return answer === question.answer;

  const normalized = normalizeAnswer(answer);
  if (!normalized) return false;
  if (normalized === normalizeAnswer(question.answer)) return true;

  return question.accept.some((pattern) => {
    try {
      return new RegExp(pattern).test(normalized);
    } catch {
      return false;
    }
  });
}
