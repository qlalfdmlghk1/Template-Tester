import { addDaysToDateKey } from "@/shared/lib/date";
import { applySM2, DEFAULT_EASE_FACTOR } from "@/entities/daily/model/sm2";
import { toTextKey } from "@/entities/exam-note/model/examKey";
import type { ExamImport, ExamNote, ExamNoteReview, ExamRecord } from "@/entities/exam-note/model/exam-note.type";

/** 다시 푼 결과 — 맞혔어도 헷갈렸으면 간격을 덜 늘린다 */
export type ReviewOutcome = "wrong" | "unsure" | "sure";

const GRADE: Record<ReviewOutcome, number> = { wrong: 1, unsure: 3, sure: 5 };

/** 처음 복습하는 날 — 틀린 문제는 내일, 헷갈린 문제는 3일 뒤 */
const FIRST_REVIEW_DAYS = { wrong: 1, confused: 3 } as const;

/** 이만큼 간격이 벌어지면 익힌 문제로 본다 */
export const LEARNED_INTERVAL_DAYS = 21;

export function isDue(note: Pick<ExamNote, "nextReviewDate">, todayKey: string): boolean {
  return note.nextReviewDate <= todayKey;
}

export function isLearned(note: Pick<ExamNote, "interval">): boolean {
  return note.interval >= LEARNED_INTERVAL_DAYS;
}

export function getNextReview(note: ExamNoteReview, outcome: ReviewOutcome, todayKey: string): ExamNoteReview {
  const state = applySM2(note, GRADE[outcome]);
  return { ...state, nextReviewDate: addDaysToDateKey(todayKey, state.interval) };
}

/**
 * 가져온 결과를 저장할 문서로 만든다.
 * - 이미 가져온 결과나 그보다 오래된 결과면 있던 오답(복습 진행)을 건드리지 않는다
 * - 다른 회차에서 같은 문제를 또 틀렸으면 복습을 처음부터 다시 시작한다
 */
export function buildExamDocs(exam: ExamImport, existing: ExamNote[], userId: string, todayKey: string) {
  const { questions, ...summary } = exam;
  const record: ExamRecord = { ...summary, userId, id: `${userId}__${toTextKey(`${exam.title}|${exam.takenAt}`)}` };
  const existingById = new Map(existing.map((note) => [note.id, note]));

  const notes: ExamNote[] = [];
  questions.forEach((question) => {
    const id = `${userId}__${toTextKey(question.question + question.choices.join("|"))}`;
    if ((existingById.get(id)?.createdAt ?? 0) >= exam.takenAt) return;

    notes.push({
      ...question,
      id,
      userId,
      examId: record.id,
      examTitle: exam.title,
      easeFactor: DEFAULT_EASE_FACTOR,
      interval: 0,
      repetitions: 0,
      nextReviewDate: addDaysToDateKey(todayKey, FIRST_REVIEW_DAYS[question.reason]),
      createdAt: exam.takenAt,
    });
  });

  return { record, notes };
}

/** 아직 익히지 못한 문제가 많은 주제 순 */
export function getWeakTopics(notes: ExamNote[], limit = 3): { name: string; count: number }[] {
  const counts = new Map<string, number>();
  notes.filter((note) => !isLearned(note)).forEach((note) => counts.set(note.topic, (counts.get(note.topic) ?? 0) + 1));
  return [...counts]
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name))
    .slice(0, limit);
}
