import { useLayoutEffect, useState } from "react";
import type { RefObject } from "react";

interface ColumnLayout {
  /** 헤더 왼쪽 끝에서 첫 메뉴까지 (px) */
  left: number;
  /** 메뉴마다의 너비 (px) */
  widths: number[];
}

/** 펼친 목록을 메뉴 바로 아래에 맞추려고 메뉴의 위치를 잰다. 헤더 안에서 자리가 바뀔 수 있어 미리 정해 둘 수 없다 */
export function useColumnLayout(rowRef: RefObject<HTMLElement | null>, isOpen: boolean): ColumnLayout | null {
  const [layout, setLayout] = useState<ColumnLayout | null>(null);

  useLayoutEffect(() => {
    const row = rowRef.current;
    const nav = row?.closest("nav");
    if (!isOpen || !row || !nav) return;
    const measure = () =>
      setLayout({
        left: row.getBoundingClientRect().left - nav.getBoundingClientRect().left,
        widths: [...row.children].map((child) => child.getBoundingClientRect().width),
      });
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, [isOpen, rowRef]);

  return layout;
}
