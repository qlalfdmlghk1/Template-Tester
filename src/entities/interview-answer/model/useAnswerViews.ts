import { useCallback, useEffect, useState } from "react";
import { getInterviewTarget, saveInterviewTarget } from "../api/interviewTarget.api";
import { getAnswerView, getTargets } from "./answerVersion";
import type { InterviewAnswer } from "./interview-answer.type";

/** 답변마다 어느 회사 버전을 보여줄지 고른다. 준비하는 회사는 계정에 남고, 질문마다 고른 것은 화면을 닫으면 사라진다 */
export function useAnswerViews(answers: InterviewAnswer[]) {
  const [savedTarget, setSavedTarget] = useState<string | null>(null);
  const [picked, setPicked] = useState<Record<string, string>>({});

  useEffect(() => {
    let isActive = true;
    const load = async () => {
      const saved = await getInterviewTarget();
      if (isActive) setSavedTarget(saved);
    };
    load().catch((error) => console.error("준비하는 회사 조회 실패:", error));
    return () => {
      isActive = false;
    };
  }, []);

  const targets = getTargets(answers);
  const target = savedTarget !== null && targets.includes(savedTarget) ? savedTarget : null;

  const changeTarget = useCallback(async (next: string | null) => {
    setSavedTarget(next);
    setPicked({});
    await saveInterviewTarget(next);
  }, []);

  const pickVersion = useCallback((id: string, name: string) => setPicked((prev) => ({ ...prev, [id]: name })), []);
  const toView = (item: InterviewAnswer) => getAnswerView(item, target, picked[item.id]);

  return { targets, target, changeTarget, pickVersion, toView };
}
