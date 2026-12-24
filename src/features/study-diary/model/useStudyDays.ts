import { useCallback, useEffect, useMemo, useState } from "react";
import { getStudyDays, saveStudyDay } from "@/entities/study-day/api/studyDay.api";
import { createStudyDay } from "@/entities/study-day/model/study-day.type";
import type { StudyDay, StudyDayPatch } from "@/entities/study-day/model/study-day.type";

/** 날짜별 할 일과 메모 */
export function useStudyDays() {
  const [days, setDays] = useState<StudyDay[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    getStudyDays()
      .then(setDays)
      .catch((error) => {
        console.error("공부 다이어리 조회 실패:", error);
        setHasError(true);
      })
      .finally(() => setIsLoading(false));
  }, []);

  const daysByDate = useMemo(() => new Map(days.map((day) => [day.dateKey, day])), [days]);

  /** 화면에 먼저 반영하고 저장한다. 실패하면 되돌리고 던진다 */
  const updateDay = useCallback(async (dateKey: string, patch: StudyDayPatch) => {
    let before: StudyDay | undefined;
    setDays((prev) => {
      before = prev.find((day) => day.dateKey === dateKey);
      const next = { ...(before ?? createStudyDay(dateKey)), ...patch };
      return [...prev.filter((day) => day.dateKey !== dateKey), next];
    });

    try {
      await saveStudyDay(dateKey, patch);
    } catch (error) {
      setDays((prev) => [...prev.filter((day) => day.dateKey !== dateKey), ...(before ? [before] : [])]);
      throw error;
    }
  }, []);

  return { days, daysByDate, isLoading, hasError, updateDay };
}
