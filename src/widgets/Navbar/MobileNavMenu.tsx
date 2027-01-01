import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { cn } from "@/shared/lib/cn";
import { AppIcon } from "@/shared/ui/atoms/AppIcon";
import { AppIconButton } from "@/shared/ui/atoms/AppIconButton";
import { AppDrawer } from "@/shared/ui/molecules/AppDrawer";
import { InstallAppButton } from "@/features/install-app/ui/InstallAppButton";
import { MenuIcon } from "./icons";
import { isPageActive, navMenu } from "./model/navMenu";

/** 좁은 화면의 메뉴. 오른쪽에서 열리고, 화면 안의 탭은 들어가면 바로 보여서 늘어놓지 않는다 */
export default function MobileNavMenu() {
  const { pathname } = useLocation();
  const [isOpen, setIsOpen] = useState(false);

  return (
    <div className="md:hidden -mr-3">
      <AppIconButton icon={<MenuIcon />} label="메뉴 열기" size="lg" tooltip={false} aria-haspopup="dialog" aria-expanded={isOpen} onClick={() => setIsOpen(true)} />

      <AppDrawer open={isOpen} onClose={() => setIsOpen(false)} title="메뉴" size="sm">
        <nav aria-label="전체 메뉴" className="flex flex-col gap-4 -mx-3">
          {navMenu.map(({ id, label, pages }) => (
            <section key={id} aria-label={label}>
              {pages.length > 1 && <p className="px-3 pb-1 text-sm font-medium text-textSecondary">{label}</p>}
              {pages.map((page) => {
                const isActive = isPageActive(pathname, page);
                return (
                  <Link
                    key={page.path}
                    to={page.path}
                    aria-current={isActive ? "page" : undefined}
                    onClick={() => setIsOpen(false)}
                    className={cn("flex items-center gap-3 min-h-[48px] px-3 text-base rounded-md", isActive ? "bg-brand-soft font-medium text-brand-ink" : "text-text")}
                  >
                    <AppIcon name={page.icon} className={cn("shrink-0", !isActive && "text-textSecondary")} />
                    {page.label}
                  </Link>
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
