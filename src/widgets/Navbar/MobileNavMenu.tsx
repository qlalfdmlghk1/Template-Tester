import { useState, useRef, useEffect } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { cn } from "@/shared/lib/cn";
import { navMenu, isPathActive, getEntryItems } from "./model/navMenu";

const PANEL_ID = "mobile-nav-panel";

/**
 * 모바일 전용 메뉴 — 햄버거 버튼 + 화면 폭 전체로 펼쳐지는 목록.
 * 넓은 화면의 펼침 메뉴는 NavMenu가 맡고, 항목 정의(navMenu)는 둘이 공유한다.
 */
export default function MobileNavMenu() {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!isOpen) return;

    // iOS Safari는 빈 영역 탭에 mousedown을 쏘지 않으므로 pointerdown을 듣는다
    const handlePointerDownOutside = (event: PointerEvent) => {
      if (!containerRef.current?.contains(event.target as Node)) setIsOpen(false);
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setIsOpen(false);
      buttonRef.current?.focus();
    };

    document.addEventListener("pointerdown", handlePointerDownOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDownOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen]);

  const handleNavigate = (path: string) => {
    setIsOpen(false);
    navigate(path);
  };

  return (
    // position을 주지 않아야 패널의 absolute 기준이 <nav>(sticky)가 된다
    <div ref={containerRef} className="sm:hidden">
      <button
        ref={buttonRef}
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-label={isOpen ? "메뉴 닫기" : "메뉴 열기"}
        aria-expanded={isOpen}
        aria-controls={PANEL_ID}
        className="flex items-center justify-center w-11 h-11 -mr-2 rounded-md text-text"
      >
        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d={isOpen ? "M6 18L18 6M6 6l12 12" : "M4 6h16M4 12h16M4 18h16"}
          />
        </svg>
      </button>

      {isOpen && (
        <div
          id={PANEL_ID}
          className="absolute top-full left-0 right-0 max-h-[calc(100dvh-100%)] overflow-y-auto bg-surface border-b border-border shadow-[0_8px_16px_rgba(0,0,0,0.08)] px-4 pt-2 pb-4"
        >
          {navMenu.map((entry) => (
            <section key={entry.id} aria-label={entry.label} className="pt-3">
              <p className="px-3 pb-1 text-xs font-semibold text-textSecondary">{entry.label}</p>
              {getEntryItems(entry).map((item) => {
                const isActive = isPathActive(pathname, item.path, item.exact);

                return (
                  <button
                    key={item.path}
                    type="button"
                    onClick={() => handleNavigate(item.path)}
                    aria-current={isActive ? "page" : undefined}
                    className={cn(
                      "flex items-center w-full min-h-[44px] px-3 text-left text-base rounded-md",
                      isActive && "bg-blue-50 text-primary font-medium",
                      !isActive && (item.comingSoon ? "text-gray-400" : "text-text"),
                    )}
                  >
                    {item.label}
                  </button>
                );
              })}
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
