import { useCallback, useEffect, useState } from "react";
import { getGoal, saveGoal } from "../api/goal.api";
import type { Goal } from "./goal.type";

/** 장기 목표. 불러오기 전이거나 실패하면 null이라, 빈 목표로 덮어쓰지 않는다 */
export function useGoal() {
  const [goal, setGoal] = useState<Goal | null>(null);
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    let isActive = true;
    getGoal()
      .then((saved) => isActive && setGoal(saved))
      .catch((error) => {
        console.error("장기 목표 조회 실패:", error);
        if (isActive) setHasError(true);
      });
    return () => {
      isActive = false;
    };
  }, []);

  /** 저장하지 못하면 되돌리고 던진다 */
  const changeGoal = useCallback(
    async (patch: Partial<Goal>) => {
      if (!goal) return;
      const next = { ...goal, ...patch };
      setGoal(next);
      try {
        await saveGoal(next);
      } catch (error) {
        console.error("장기 목표 저장 실패:", error);
        setGoal(goal);
        throw error;
      }
    },
    [goal],
  );

  return { goal, hasError, changeGoal };
}
