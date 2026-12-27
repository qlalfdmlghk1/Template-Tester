import { useEffect, useState } from "react";
import { fetchCodetreeSolves } from "../api/codetree.api";
import type { CodetreeSolve } from "../api/codetree.api";

/** GitHub는 열쇠 없이 한 시간에 60번까지 읽을 수 있다 */
const MIN_INTERVAL_MS = 90 * 1000;

/** 코드트리에서 혼자 풀어 제출한 문제. 문제를 풀고 돌아오면 다시 읽는다. 아직 읽지 못했으면 null */
export function useCodetreeSolves(): CodetreeSolve[] | null {
  const [solves, setSolves] = useState<CodetreeSolve[] | null>(null);

  useEffect(() => {
    let isActive = true;
    let lastReadAt = -Infinity;
    const read = async () => {
      if (document.visibilityState === "hidden" || Date.now() - lastReadAt < MIN_INTERVAL_MS) return;
      lastReadAt = Date.now();
      try {
        const next = await fetchCodetreeSolves();
        if (isActive) setSolves(next);
      } catch (error) {
        // 못 읽어도 직접 체크할 수 있으니 계획은 그대로 보여준다
        console.error("코드트리 레포 읽기 실패:", error);
      }
    };
    void read();
    document.addEventListener("visibilitychange", read);
    window.addEventListener("focus", read);
    return () => {
      isActive = false;
      document.removeEventListener("visibilitychange", read);
      window.removeEventListener("focus", read);
    };
  }, []);

  return solves;
}
