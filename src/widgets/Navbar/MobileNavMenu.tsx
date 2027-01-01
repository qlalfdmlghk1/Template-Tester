import { useState } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { cn } from "@/shared/lib/cn";
import { AppIconButton } from "@/shared/ui/atoms/AppIconButton";
import { AppDrawer } from "@/shared/ui/molecules/AppDrawer";
import { InstallAppButton } from "@/features/install-app/ui/InstallAppButton";
import { navMenu, isNavMenuGroup, isPathActive } from "./model/navMenu";

const menuIcon = (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.75} strokeLinecap="round" aria-hidden="true">
    <path d="M4 6h16M4 12h16M4 18h16" />
  </svg>
);

/**
 * 모바일 전용 메뉴 — 햄버거 버튼을 누르면 DS AppDrawer가 오른쪽에서 열린다.
 * 넓은 화면의 펼침 메뉴는 NavMenu가 맡고, 항목 정의(navMenu)는 둘이 공유한다.
 */
export default function MobileNavMenu() {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [isOpen, setIsOpen] = useState(false);

  const handleNavigate = (path: string) => {
    setIsOpen(false);
    navigate(path);
  };

  return (
    <div className="sm:hidden -mr-3">
      <AppIconButton
        icon={menuIcon}
        label="메뉴 열기"
        size="lg"
        tooltip={false}
        aria-haspopup="dialog"
        aria-expanded={isOpen}
        onClick={() => setIsOpen(true)}
      />

      <AppDrawer open={isOpen} onClose={() => setIsOpen(false)} title="메뉴" size="sm">
        <nav aria-label="전체 메뉴" className="flex flex-col gap-4 -mx-3">
          {navMenu.map((entry) => (
            <section key={entry.id} aria-label={entry.label}>
              {isNavMenuGroup(entry) && <p className="px-3 pb-1 text-xs font-medium text-textSecondary">{entry.label}</p>}
              {/* 화면 안의 탭은 들어가면 바로 보여서, 좁은 메뉴에는 늘어놓지 않는다 */}
              {(isNavMenuGroup(entry) ? entry.items : [entry]).map((item) => {
                const isActive = isPathActive(pathname, item.path, item.exact);

                return (
                  <button
                    key={item.path}
                    type="button"
                    onClick={() => handleNavigate(item.path)}
                    aria-current={isActive ? "page" : undefined}
                    className={cn(
                      "flex items-center w-full min-h-[48px] px-3 text-left text-base rounded-md",
                      isActive && "bg-brand-soft text-brand-ink font-medium",
                      !isActive && (item.comingSoon ? "text-gray-400" : "text-text"),
                    )}
                  >
                    {item.label}
                  </button>
                );
              })}
            </section>
          ))}
        </nav>
        <InstallAppButton size="lg" fullWidth className="mt-6" />
      </AppDrawer>
    </div>
  );
}
