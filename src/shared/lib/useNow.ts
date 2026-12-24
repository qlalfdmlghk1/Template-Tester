import { useEffect, useState } from "react";

const TICK_MS = 15 * 1000;

/** 남은 시간과 날짜가 저절로 바뀌도록 주기적으로 갱신되는 현재 시각. 탭으로 돌아왔을 때도 맞춘다 */
export function useNow(): number {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const sync = () => setNow(Date.now());
    const timer = setInterval(sync, TICK_MS);
    document.addEventListener("visibilitychange", sync);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", sync);
    };
  }, []);

  return now;
}
