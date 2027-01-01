import { Link, useLocation } from "react-router-dom";
import { cn } from "@/shared/lib/cn";
import { AppIcon } from "@/shared/ui/atoms/AppIcon";
import { getLinkGroups, isSectionActive, navMenu } from "./model/navMenu";
import { useHoverMenu } from "./model/useHoverMenu";

/** 넓은 화면의 메뉴. 마우스를 올린 메뉴의 목록이 바로 아래에 펼쳐진다 */
export default function NavMenu() {
  const location = useLocation();
  const { openId, containerRef, getMenuProps, close, toggle } = useHoverMenu<HTMLDivElement>();

  return (
    <div ref={containerRef} className="hidden md:flex self-stretch">
      {navMenu.map((section) => {
        const isActive = isSectionActive(location.pathname, section);
        const isOpen = openId === section.id;
        return (
          <div key={section.id} className="relative flex" {...getMenuProps(section.id)}>
            <Link
              to={section.pages[0].path}
              aria-haspopup="true"
              aria-expanded={isOpen}
              onClick={(event) => toggle(section.id, event)}
              className={cn(
                "relative flex items-center px-3 lg:px-5 text-base whitespace-nowrap transition-colors",
                isActive ? "font-bold text-text" : "font-medium text-textSecondary",
                isOpen && "text-text",
              )}
            >
              {section.label}
              <span
                aria-hidden="true"
                className={cn(
                  "absolute -bottom-px inset-x-3 lg:inset-x-5 h-[3px] rounded-full bg-primary transition-transform duration-200 motion-reduce:transition-none",
                  isOpen || (isActive && openId === null) ? "scale-x-100" : "scale-x-0",
                )}
              />
            </Link>

            {isOpen && (
              // 메뉴와 목록 사이의 틈은 pt로 채워서, 마우스가 내려가는 동안 벗어나지 않게 한다
              <div className="absolute top-full left-1/2 z-dropdown -translate-x-1/2 pt-2">
                <div className="flex gap-2 p-2 rounded-2xl border border-border bg-surface shadow-raised animate-drop motion-reduce:animate-none">
                  {getLinkGroups(section, location).map(({ title, links }) => (
                    <div key={title ?? section.id} className="w-44">
                      {title && <p className="px-3 pt-2 pb-1 text-sm font-semibold text-textSecondary">{title}</p>}
                      <ul className="list-none">
                        {links.map(({ label, icon, to, isActive: isCurrent }) => (
                          <li key={to}>
                            <Link
                              to={to}
                              aria-current={isCurrent ? "page" : undefined}
                              onClick={close}
                              className={cn(
                                "group flex items-center gap-3 p-2 text-base rounded-xl whitespace-nowrap text-text transition-colors hover:bg-brand-soft hover:text-brand-ink",
                                isCurrent && "font-semibold text-brand-ink",
                              )}
                            >
                              <span
                                className={cn(
                                  "flex items-center justify-center shrink-0 w-9 h-9 rounded-lg transition-colors",
                                  isCurrent ? "bg-primary text-white" : "bg-brand-soft text-brand-ink group-hover:bg-surface",
                                )}
                              >
                                <AppIcon name={icon} size={20} />
                              </span>
                              {label}
                            </Link>
                          </li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
