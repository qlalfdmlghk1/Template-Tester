import { useState, useRef, useEffect, useLayoutEffect } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { cn } from "@/shared/lib/cn";
import { navMenu, isNavMenuGroup, isEntryActive, isItemActive, getEntryItems, getItemPath } from "./model/navMenu";

const TRIGGER_CLASS =
  "flex items-center gap-1 px-2 sm:px-3 lg:px-4 py-1.5 sm:py-2 border-none bg-transparent text-xs sm:text-sm lg:text-base font-medium cursor-pointer rounded-md transition-colors duration-200 whitespace-nowrap hover:text-primary";

/** 트리거와 컬럼이 어긋나지 않게 같은 간격을 쓴다 */
const GAP_CLASS = "gap-1 lg:gap-4 min-[1180px]:gap-6";

/** 펼침 패널 컬럼을 트리거 바로 아래 정렬하기 위한 측정값 */
interface ColumnLayout {
  /** <nav> 좌측 끝 기준 트리거 행의 left 오프셋 (px) */
  left: number;
  /** 각 트리거의 너비 (px) — 컬럼 너비로 그대로 사용 */
  widths: number[];
}

/** 메뉴를 눌러 옮겨 간 직후인지 보는 시간(ms)과 거리(px) */
const SETTLE_MS = 1500;
const SETTLE_PX = 30;
/** 마지막으로 메뉴를 누른 곳. 화면마다 메뉴를 새로 그려서 컴포넌트 밖에 둔다 */
let lastPress = { x: 0, y: 0, at: -SETTLE_MS };

function rememberPress(event: React.MouseEvent) {
  lastPress = { x: event.clientX, y: event.clientY, at: event.timeStamp };
}

export default function NavMenu() {
  const navigate = useNavigate();
  const location = useLocation();
  const [isExpanded, setIsExpanded] = useState(false);
  const [columnLayout, setColumnLayout] = useState<ColumnLayout | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRowRef = useRef<HTMLDivElement>(null);
  const closeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  /** 직전 입력 수단. 키보드(Enter)로 눌린 경우 pointerdown 이 없어 기본값 mouse 를 유지한다. */
  const pointerTypeRef = useRef<string>("mouse");

  useEffect(() => {
    if (!isExpanded) return;

    // mousedown 이 아니라 pointerdown 을 듣는다. iOS Safari 는 핸들러 없는 영역을
    // 탭할 때 호환 마우스 이벤트를 쏘지 않아, 터치에서 "바깥 탭으로 닫기"가 불발된다.
    const handlePointerDownOutside = (event: PointerEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsExpanded(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setIsExpanded(false);
      }
    };

    document.addEventListener("pointerdown", handlePointerDownOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDownOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isExpanded]);

  // 트리거 행은 헤더의 justify-between 레이아웃 안에 있어 위치가 고정값이 아니다.
  // 패널은 <nav> 전체 폭이므로, 컬럼을 트리거 아래에 맞추려면 실제 위치를 재야 한다.
  useLayoutEffect(() => {
    if (!isExpanded) return;

    const row = triggerRowRef.current;
    const nav = row?.closest("nav");
    if (!row || !nav) return;

    const measure = () => {
      const navRect = nav.getBoundingClientRect();
      const rowRect = row.getBoundingClientRect();
      setColumnLayout({
        left: rowRect.left - navRect.left,
        widths: Array.from(row.children).map((child) => child.getBoundingClientRect().width),
      });
    };

    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, [isExpanded]);

  // 언마운트 시 예약된 닫힘 타이머 정리
  useEffect(() => {
    return () => {
      if (closeTimerRef.current) clearTimeout(closeTimerRef.current);
    };
  }, []);

  const cancelScheduledClose = () => {
    if (closeTimerRef.current) {
      clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
  };

  // 호버 개폐는 마우스에만 적용한다. 터치 브라우저는 탭 한 번에
  // pointerenter → click 을 연달아 쏘므로, 터치까지 호버로 열면
  // 열자마자 click 이 도로 닫아 메뉴가 안 열린 것처럼 보인다.
  const handlePointerEnter = (event: React.PointerEvent) => {
    if (event.pointerType !== "mouse") return;
    // 새 화면의 메뉴가 가만히 있는 마우스 밑에 그려져도 pointerenter 가 뜬다. 방금 누른 자리면 다시 펼치지 않는다
    const isSettling = event.timeStamp - lastPress.at < SETTLE_MS && Math.hypot(event.clientX - lastPress.x, event.clientY - lastPress.y) < SETTLE_PX;
    if (isSettling) return;
    cancelScheduledClose();
    setIsExpanded(true);
  };

  // 트리거 행과 패널 사이에는 <nav> 하단 테두리가 있어, 그 위를 지나는 순간
  // pointerleave 가 뜰 수 있다. 짧은 유예를 두어 이동 중 닫히지 않게 한다.
  const handlePointerLeave = (event: React.PointerEvent) => {
    if (event.pointerType !== "mouse") return;
    cancelScheduledClose();
    closeTimerRef.current = setTimeout(() => setIsExpanded(false), 120);
  };

  const handleTriggerPointerDown = (event: React.PointerEvent) => {
    pointerTypeRef.current = event.pointerType || "mouse";
  };

  const handleGroupTriggerClick = (event: React.MouseEvent<HTMLButtonElement>) => {
    cancelScheduledClose();

    // 키보드(Enter/Space)로 발생한 click 은 detail === 0 이고 pointerdown 이 없다.
    // 직전 포인터 종류와 무관하게 토글해야 키보드만으로도 닫을 수 있다.
    // 터치·펜도 호버가 없으므로 탭으로 토글한다.
    if (event.detail === 0 || pointerTypeRef.current !== "mouse") {
      setIsExpanded((prev) => !prev);
      return;
    }

    // 마우스는 호버로 이미 열려 있으므로 클릭이 닫지 않게 한다(눌러도 반응 없어 보이는 문제).
    setIsExpanded(true);
  };

  const handleNavigate = (path: string, event: React.MouseEvent) => {
    rememberPress(event);
    cancelScheduledClose();
    setIsExpanded(false);
    navigate(path);
  };

  return (
    // 펼침 패널은 화면 전체 폭이라 <nav>(sticky) 기준으로 위치를 잡는다.
    // 이 컨테이너에는 position을 주지 않아야 패널의 absolute 기준이 <nav>가 된다.
    <div
      ref={containerRef}
      // py/-my 로 히트 영역을 헤더 세로 패딩만큼 넓혀 <nav> 하단까지 닿게 한다.
      // (그 패딩은 부모 것이라, 없으면 트리거 → 패널로 내려가는 도중 닫힌다)
      className="hidden sm:block shrink-0 mr-4 py-4 -my-4"
      onPointerEnter={handlePointerEnter}
      onPointerLeave={handlePointerLeave}
    >
      <div ref={triggerRowRef} className={cn("flex flex-nowrap", GAP_CLASS)}>
        {navMenu.map((entry) => {
          const isActive = isEntryActive(entry, location.pathname);
          const isGroup = isNavMenuGroup(entry);
          const hasSubmenu = isGroup || Boolean(entry.tabs);

          return (
            <button
              key={entry.id}
              type="button"
              aria-haspopup={isGroup ? "menu" : undefined}
              aria-expanded={isGroup ? isExpanded : undefined}
              onPointerDown={handleTriggerPointerDown}
              onClick={(event) => (isGroup ? handleGroupTriggerClick(event) : handleNavigate(entry.path, event))}
              className={cn(TRIGGER_CLASS, isActive ? "bg-brand-soft text-brand-ink" : "text-textSecondary")}
            >
              {entry.label}
              {hasSubmenu && (
                <svg
                  className={cn("hidden md:block w-3 h-3 shrink-0 transition-transform duration-200", isExpanded && "rotate-180")}
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                  aria-hidden="true"
                >
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                </svg>
              )}
            </button>
          );
        })}
      </div>

      {isExpanded && (
        <div
          role="menu"
          className="absolute top-full left-0 right-0 bg-surface border-b border-border shadow-[0_8px_16px_rgba(0,0,0,0.08)]"
        >
          <div className={cn("flex py-4", GAP_CLASS)} style={{ paddingLeft: columnLayout?.left }}>
            {navMenu.map((entry, index) => (
              // 컬럼을 트리거 너비로 고정해야 뒤쪽 컬럼이 밀리지 않는다.
              // 라벨이 더 긴 항목은 줄을 바꾸지 않고 컬럼 밖으로 조금 넘긴다.
              <div
                key={entry.id}
                className="flex flex-col items-start shrink-0 gap-1"
                style={{ width: columnLayout?.widths[index] }}
              >
                {getEntryItems(entry).map((item) => {
                  const isCurrent = isItemActive(location, item);

                  return (
                    <button
                      key={getItemPath(item)}
                      type="button"
                      role="menuitem"
                      onClick={(event) => handleNavigate(getItemPath(item), event)}
                      className={cn(
                        "min-w-full px-2 sm:px-3 lg:px-4 py-2 text-left text-sm lg:text-base rounded-md transition-colors hover:bg-brand-soft whitespace-nowrap",
                        // 준비 중인 메뉴는 별도 라벨 없이 색만 연하게 두어 구분한다
                        isCurrent ? "bg-brand-soft text-brand-ink font-medium" : item.comingSoon ? "text-gray-400" : "text-text",
                      )}
                    >
                      {item.label}
                    </button>
                  );
                })}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
