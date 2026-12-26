import { useCallback, useSyncExternalStore } from "react";

/** 화면 조건이 맞는지. 폭에 따라 구조가 아예 달라질 때만 쓰고, 모양만 바뀌면 Tailwind 접두사를 쓴다 */
export function useMediaQuery(query: string): boolean {
  const subscribe = useCallback(
    (onChange: () => void) => {
      const media = window.matchMedia(query);
      media.addEventListener("change", onChange);
      return () => media.removeEventListener("change", onChange);
    },
    [query],
  );
  return useSyncExternalStore(subscribe, () => window.matchMedia(query).matches);
}
