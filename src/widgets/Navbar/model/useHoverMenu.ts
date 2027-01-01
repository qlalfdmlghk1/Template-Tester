import { useEffect, useRef, useState } from "react";
import type { FocusEvent, MouseEvent, PointerEvent as ReactPointerEvent } from "react";

/** 메뉴를 눌러 옮겨 간 직후인지 보는 시간(ms)과 거리(px) */
const SETTLE_MS = 1500;
const SETTLE_PX = 30;
/** 마우스가 목록으로 내려가다 살짝 벗어나도 닫히지 않게 기다리는 시간(ms) */
const CLOSE_DELAY_MS = 120;
/** 마지막으로 메뉴를 누른 곳. 화면마다 메뉴를 새로 그려서 밖에 둔다 */
let lastPress = { x: 0, y: 0, at: -SETTLE_MS };

/**
 * 마우스는 올리면 펼치고 누르면 이동한다. 올릴 수 없는 터치와 키보드는 누르면 펼친다.
 * 터치 브라우저는 탭 한 번에 pointerenter와 click을 이어서 쏘므로, 올려서 펼치는 것은 마우스에만 적용한다
 */
export function useHoverMenu<T extends HTMLElement>() {
  /** 펼친 메뉴. 한 번에 하나만 펼친다 */
  const [openId, setOpenId] = useState<string | null>(null);
  const containerRef = useRef<T>(null);
  const closeTimer = useRef(0);
  const pointerType = useRef("mouse");

  useEffect(() => () => window.clearTimeout(closeTimer.current), []);

  useEffect(() => {
    if (openId === null) return;
    // iOS Safari는 빈 곳을 탭할 때 mousedown을 쏘지 않아 pointerdown을 듣는다
    const handlePointerDown = (event: PointerEvent) => {
      if (!containerRef.current?.contains(event.target as Node)) setOpenId(null);
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpenId(null);
    };
    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [openId]);

  const close = (event: MouseEvent) => {
    lastPress = { x: event.clientX, y: event.clientY, at: event.timeStamp };
    window.clearTimeout(closeTimer.current);
    setOpenId(null);
  };

  return {
    openId,
    containerRef,
    /** 링크를 눌러 이동할 때 */
    close,
    /** 메뉴 하나와 그 아래 목록을 함께 감싸는 곳 */
    getMenuProps: (id: string) => ({
      onPointerEnter: (event: ReactPointerEvent) => {
        if (event.pointerType !== "mouse") return;
        // 새 화면의 메뉴가 가만히 있는 마우스 밑에 그려져도 뜬다. 방금 누른 자리면 다시 펼치지 않는다
        const isSettling = event.timeStamp - lastPress.at < SETTLE_MS && Math.hypot(event.clientX - lastPress.x, event.clientY - lastPress.y) < SETTLE_PX;
        if (isSettling) return;
        window.clearTimeout(closeTimer.current);
        setOpenId(id);
      },
      onPointerLeave: (event: ReactPointerEvent) => {
        if (event.pointerType !== "mouse") return;
        window.clearTimeout(closeTimer.current);
        closeTimer.current = window.setTimeout(() => setOpenId(null), CLOSE_DELAY_MS);
      },
      onPointerDownCapture: (event: ReactPointerEvent) => {
        pointerType.current = event.pointerType || "mouse";
      },
      onBlur: (event: FocusEvent) => {
        if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget as Node)) setOpenId(null);
      },
    }),
    /** 맨 위 메뉴를 눌렀을 때. 키보드로 누른 click은 detail이 0이다 */
    toggle: (id: string, event: MouseEvent) => {
      if (event.detail !== 0 && pointerType.current === "mouse") return close(event);
      event.preventDefault();
      setOpenId((prev) => (prev === id ? null : id));
    },
  };
}
