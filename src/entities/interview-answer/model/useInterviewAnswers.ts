import { useCallback, useEffect, useState } from "react";
import { applyAnswerChanges, getInterviewAnswers, updateInterviewAnswer } from "../api/interviewAnswer.api";
import type { InterviewAnswer, InterviewAnswerPatch } from "./interview-answer.type";

/** 내 면접 답변과 연습 기록 (Firestore `interviewAnswers`). 레포와 맞추는 일은 useAnswerRepo가 한다 */
export function useInterviewAnswers() {
  const [answers, setAnswers] = useState<InterviewAnswer[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [hasError, setHasError] = useState(false);

  const load = useCallback(async () => {
    try {
      setAnswers(await getInterviewAnswers());
      setHasError(false);
    } catch (error) {
      console.error("면접 답변 조회 실패:", error);
      setHasError(true);
    } finally {
      setIsLoading(false);
    }
  }, []);

  const reload = useCallback(() => {
    setIsLoading(true);
    return load();
  }, [load]);

  useEffect(() => {
    load();
  }, [load]);

  const updateAnswer = useCallback(async (id: string, patch: InterviewAnswerPatch) => {
    await updateInterviewAnswer(id, patch);
    setAnswers((prev) => prev.map((item) => (item.id === id ? { ...item, ...patch } : item)));
  }, []);

  const applyChanges = useCallback(
    async (changes: Parameters<typeof applyAnswerChanges>[0]) => {
      await applyAnswerChanges(changes);
      await load();
    },
    [load],
  );

  return { answers, isLoading, hasError, reload, updateAnswer, applyChanges };
}
