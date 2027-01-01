import { useCallback, useEffect, useRef, useState } from "react";
import { getAiceStudy, saveAiceStudy } from "../api/aice.api";
import type { AiceStudy } from "./aiceStudy";

/** AICE 코드 외우기 기록. 다른 기기에서 풀고 돌아오면 다시 읽는다 */
export function useAiceStudy() {
  const [state, setState] = useState<AiceStudy | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [hasError, setHasError] = useState(false);
  const latest = useRef<AiceStudy | null>(null);
  const savingCount = useRef(0);

  useEffect(() => {
    let isActive = true;
    const load = async () => {
      if (document.visibilityState === "hidden" || savingCount.current > 0) return;
      const before = latest.current;
      try {
        const saved = await getAiceStudy();
        // 읽는 사이에 외운 것이 있으면 그것을 지킨다
        if (!isActive || latest.current !== before) return;
        latest.current = saved;
        setState(saved);
        setHasError(false);
      } catch (error) {
        console.error("AICE 기록 조회 실패:", error);
        if (isActive && before === null) setHasError(true);
      } finally {
        if (isActive) setIsLoading(false);
      }
    };
    void load();
    document.addEventListener("visibilitychange", load);
    return () => {
      isActive = false;
      document.removeEventListener("visibilitychange", load);
    };
  }, []);

  const update = useCallback(async (change: (prev: AiceStudy | null) => AiceStudy) => {
    const next = change(latest.current);
    if (next === latest.current) return;
    latest.current = next;
    setState(next);
    savingCount.current += 1;
    try {
      await saveAiceStudy(next);
    } finally {
      savingCount.current -= 1;
    }
  }, []);

  return { state, isLoading, hasError, update };
}
