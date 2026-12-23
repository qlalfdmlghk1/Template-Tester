import { useCallback, useEffect, useState } from "react";
import { getTodayKey } from "@/shared/lib/date";
import {
  deleteExamNote,
  getExamNotes,
  getExamRecords,
  requireUserId,
  saveExam,
  updateExamNoteReview,
} from "@/entities/exam-note/api/examNote.api";
import type { ExamImport, ExamNote, ExamRecord } from "@/entities/exam-note/model/exam-note.type";
import { buildExamDocs, getNextReview } from "./schedule";
import type { ReviewOutcome } from "./schedule";

/** 시험 오답과 응시 기록 */
export function useExamNotes() {
  const [notes, setNotes] = useState<ExamNote[]>([]);
  const [records, setRecords] = useState<ExamRecord[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [hasError, setHasError] = useState(false);

  const reload = useCallback(async () => {
    setIsLoading(true);
    try {
      const [loadedNotes, loadedRecords] = await Promise.all([getExamNotes(), getExamRecords()]);
      setNotes(loadedNotes);
      setRecords(loadedRecords);
      setHasError(false);
    } catch (error) {
      console.error("시험 오답 조회 실패:", error);
      setHasError(true);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    reload();
  }, [reload]);

  /** @returns 새로 담은 문제 수 (이미 담은 결과면 0) */
  const importExam = useCallback(
    async (exam: ExamImport): Promise<number> => {
      const docs = buildExamDocs(exam, notes, requireUserId(), getTodayKey());
      await saveExam(docs.record, docs.notes);
      await reload();
      return docs.notes.length;
    },
    [notes, reload],
  );

  const reviewNote = useCallback(async (note: ExamNote, outcome: ReviewOutcome): Promise<string> => {
    const review = getNextReview(note, outcome, getTodayKey());
    await updateExamNoteReview(note.id, review);
    setNotes((prev) => prev.map((item) => (item.id === note.id ? { ...item, ...review } : item)));
    return review.nextReviewDate;
  }, []);

  const removeNote = useCallback(async (id: string) => {
    await deleteExamNote(id);
    setNotes((prev) => prev.filter((item) => item.id !== id));
  }, []);

  return { notes, records, isLoading, hasError, reload, importExam, reviewNote, removeNote };
}
