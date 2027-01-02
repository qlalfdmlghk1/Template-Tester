import { useEffect, useRef, useState } from "react";
import type { MouseEvent, ReactNode } from "react";
import type { Highlight } from "@/entities/interview-answer/model/highlight";
import { cn } from "@/shared/lib/cn";

interface HighlighterProps {
  highlights: Highlight[];
  /** 글을 가리고 있을 때는 칠하지 않는다 */
  isDisabled: boolean;
  onChange: (highlights: Highlight[]) => void;
  /** HighlightText */
  children: ReactNode;
}

/** 고른 글자나 누른 형광펜 아래에 뜨는 버튼 */
interface Menu {
  label: string;
  next: Highlight[];
  isRemoving: boolean;
  /** 답변 글 안에서의 자리 (px) */
  top: number;
  left: number;
}

/** 버튼이 화면 밖으로 나가지 않게 두는 좌우 여유. 버튼 너비의 절반 */
const MENU_HALF = 60;

/** 글자를 고르면 형광펜을 칠하고, 칠한 곳을 누르면 지운다 */
export function Highlighter({ highlights, isDisabled, onChange, children }: HighlighterProps) {
  const boxRef = useRef<HTMLDivElement>(null);
  const textRef = useRef<HTMLParagraphElement>(null);
  const [menu, setMenu] = useState<Menu | null>(null);

  /** 폰의 복사 메뉴는 고른 글자 위에 떠서, 겹치지 않게 아래에 둔다 */
  const getPlace = (rect: DOMRect) => {
    const box = boxRef.current!.getBoundingClientRect();
    return { top: rect.bottom - box.top + 8, left: Math.min(Math.max((rect.left + rect.right) / 2 - box.left, MENU_HALF), box.width - MENU_HALF) };
  };

  useEffect(() => {
    if (isDisabled) return;
    const handleSelect = () => {
      const selection = document.getSelection();
      const text = textRef.current;
      const range = selection && selection.rangeCount > 0 ? selection.getRangeAt(0) : null;
      if (!text || !range || range.collapsed || !text.contains(range.commonAncestorContainer) || !range.toString().trim()) {
        setMenu((prev) => (prev?.isRemoving ? prev : null));
        return;
      }
      const before = document.createRange();
      before.selectNodeContents(text);
      before.setEnd(range.startContainer, range.startOffset);
      const start = before.toString().length;
      const lastRect = [...range.getClientRects()].at(-1) ?? range.getBoundingClientRect();
      setMenu({ label: "형광펜 칠하기", next: [...highlights, { start, end: start + range.toString().length }], isRemoving: false, ...getPlace(lastRect) });
    };
    const handlePointerDown = (event: PointerEvent) => {
      if (!(event.target as Element).closest("[data-highlight-menu]")) setMenu((prev) => (prev?.isRemoving ? null : prev));
    };
    document.addEventListener("selectionchange", handleSelect);
    document.addEventListener("pointerdown", handlePointerDown);
    return () => {
      document.removeEventListener("selectionchange", handleSelect);
      document.removeEventListener("pointerdown", handlePointerDown);
    };
  }, [highlights, isDisabled]);

  const handleTextClick = (event: MouseEvent) => {
    const mark = (event.target as Element).closest<HTMLElement>("[data-highlight]");
    if (isDisabled || !mark || !document.getSelection()?.isCollapsed) return;
    const index = Number(mark.dataset.highlight);
    setMenu({ label: "형광펜 지우기", next: highlights.filter((_, order) => order !== index), isRemoving: true, ...getPlace([...mark.getClientRects()].at(-1)!) });
  };

  const apply = () => {
    if (!menu) return;
    document.getSelection()?.removeAllRanges();
    setMenu(null);
    onChange(menu.next);
  };

  return (
    <div ref={boxRef} className="relative">
      <p ref={textRef} onClick={handleTextClick} className={cn("text-base leading-relaxed whitespace-pre-line text-text", !isDisabled && "[&_mark]:cursor-pointer")}>
        {children}
      </p>
      {menu && !isDisabled && (
        <button
          type="button"
          data-highlight-menu
          style={{ top: menu.top, left: menu.left }}
          className="absolute z-dropdown -translate-x-1/2 min-h-[44px] px-4 text-base font-semibold rounded-md bg-gray-900 text-surface shadow-raised whitespace-nowrap select-none"
          // 폰에서는 누르는 순간 고른 글자가 풀려서, 떼기 전에 칠한다
          onPointerDown={(event) => {
            event.preventDefault();
            apply();
          }}
          onClick={apply}
        >
          {menu.label}
        </button>
      )}
    </div>
  );
}
