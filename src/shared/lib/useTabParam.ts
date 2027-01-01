import { useCallback } from "react";
import { useSearchParams } from "react-router-dom";

/** 보고 있는 탭을 주소(?tab=)에 둔다. 새로고침해도 그대로 열리고, 메뉴에서 탭을 바로 열 수 있다. 주소에 없거나 모르는 탭이면 처음 탭을 연다 */
export function useTabParam<T extends string>(tabs: readonly T[], initial: T): [T, (next: T) => void] {
  const [searchParams, setSearchParams] = useSearchParams();
  const tab = tabs.find((each) => each === searchParams.get("tab")) ?? initial;
  const setTab = useCallback(
    (next: T) =>
      setSearchParams(
        (prev) => {
          const params = new URLSearchParams(prev);
          params.set("tab", next);
          return params;
        },
        { replace: true },
      ),
    [setSearchParams],
  );
  return [tab, setTab];
}
