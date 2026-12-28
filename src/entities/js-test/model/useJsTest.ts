import { useCallback, useEffect, useRef, useState } from "react";
import { getJsTest, saveJsTest } from "../api/jsTest.api";
import type { JsTest } from "./js-test.type";

/** JS 문법 점검 기록. 다른 기기에서 풀고 돌아오면 다시 읽는다 */
export function useJsTest() {
  const [state, setState] = useState<JsTest | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [hasError, setHasError] = useState(false);
  const latest = useRef<JsTest | null>(null);
  const savingCount = useRef(0);

  useEffect(() => {
    let isActive = true;
    const load = async () => {
      if (document.visibilityState === "hidden" || savingCount.current > 0) return;
      const before = latest.current;
      try {
        const saved = await getJsTest();
        // 읽는 사이에 답을 냈으면 그 답을 지킨다
        if (!isActive || latest.current !== before) return;
        latest.current = saved;
        setState(saved);
        setHasError(false);
      } catch (error) {
        console.error("JS 문법 기록 조회 실패:", error);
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

  const update = useCallback(async (change: (prev: JsTest | null) => JsTest) => {
    const next = change(latest.current);
    if (next === latest.current) return;
    latest.current = next;
    setState(next);
    savingCount.current += 1;
    try {
      await saveJsTest(next);
    } finally {
      savingCount.current -= 1;
    }
  }, []);

  return { state, isLoading, hasError, update };
}
