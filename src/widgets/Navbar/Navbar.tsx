import { Link } from "react-router-dom";
import { useAuth } from "@/features/auth/model/useAuth";
import { InstallAppButton } from "@/features/install-app/ui/InstallAppButton";
import { useTheme } from "@/shared/lib/useTheme";
import { AppIconButton } from "@/shared/ui/atoms/AppIconButton";
import { MoonIcon, SunIcon } from "./icons";
import MobileNavMenu from "./MobileNavMenu";
import NavMenu from "./NavMenu";
import UserMenu from "./UserMenu";

/** 모든 화면 위에 붙는 헤더. 넓으면 NavMenu, 좁으면 MobileNavMenu가 보인다 */
export default function Navbar() {
  const { user } = useAuth();
  const { isDark, toggleTheme } = useTheme();

  return (
    <nav aria-label="주요 메뉴" className="sticky top-0 z-navbar bg-surface border-b border-border">
      <div className="flex items-center gap-4 max-w-[1120px] mx-auto px-4 sm:px-6 py-1.5 sm:py-4">
        <Link to="/" className="flex items-center shrink-0 gap-2 mr-auto">
          <img src="/build-up.svg" alt="" className="w-7 h-7 sm:w-8 sm:h-8 shrink-0" />
          <span className="text-xl md:text-2xl font-bold leading-tight tracking-[-0.045em] whitespace-nowrap text-text">Build-UP</span>
        </Link>
        <NavMenu />
        <div className="flex items-center shrink-0 gap-1 sm:gap-4">
          {/* 좁은 폭에서는 MobileNavMenu 안에 있다. DS 버튼의 display가 hidden보다 우선해 감싸서 숨긴다 */}
          <div className="hidden lg:block shrink-0">
            <InstallAppButton />
          </div>
          <AppIconButton icon={isDark ? <SunIcon /> : <MoonIcon />} label={isDark ? "라이트 모드로 전환" : "다크 모드로 전환"} tooltipPlacement="bottom" onClick={toggleTheme} />
          {user && <UserMenu user={user} />}
          <MobileNavMenu />
        </div>
      </div>
    </nav>
  );
}
