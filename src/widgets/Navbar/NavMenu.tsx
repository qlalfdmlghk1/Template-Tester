import { useRef } from "react";
import { Link, useLocation } from "react-router-dom";
import { cn } from "@/shared/lib/cn";
import { ChevronIcon } from "./icons";
import { getLinkGroups, isSectionActive, navMenu } from "./model/navMenu";
import { useColumnLayout } from "./model/useColumnLayout";
import { useHoverMenu } from "./model/useHoverMenu";

/** 메뉴와 펼친 목록의 글자가 세로로 맞게 같은 간격을 쓴다 */
const GAP = "gap-2 lg:gap-4 min-[1180px]:gap-6";
const PADDING_X = "px-3 lg:px-4";

/** 넓은 화면의 메뉴. 마우스를 올리면 모든 메뉴의 하위 목록이 한 번에 펼쳐진다 */
export default function NavMenu() {
  const location = useLocation();
  const { isOpen, containerRef, containerProps, close, onTriggerClick } = useHoverMenu<HTMLDivElement>();
  const rowRef = useRef<HTMLDivElement>(null);
  const layout = useColumnLayout(rowRef, isOpen);

  return (
    // 펼친 목록은 헤더 전체 너비라서 <nav>를 기준으로 놓인다. 이 안에는 position을 주지 않는다.
    // py와 -my는 마우스가 목록으로 내려가는 동안 벗어나지 않게 헤더 아래 끝까지 넓힌 것이다
    <div ref={containerRef} className="hidden md:block shrink-0 py-4 -my-4" {...containerProps}>
      <div ref={rowRef} className={cn("flex", GAP)}>
        {navMenu.map((section) => (
          <Link
            key={section.id}
            to={section.pages[0].path}
            aria-haspopup="true"
            aria-expanded={isOpen}
            onClick={onTriggerClick}
            className={cn(
              "flex items-center gap-1 py-2 text-sm lg:text-base font-medium rounded-md whitespace-nowrap transition-colors hover:text-primary",
              PADDING_X,
              isSectionActive(location.pathname, section) ? "bg-brand-soft text-brand-ink" : "text-textSecondary",
            )}
          >
            {section.label}
            <ChevronIcon className={cn("w-3 h-3 shrink-0 transition-transform duration-200", isOpen && "rotate-180")} />
          </Link>
        ))}
      </div>

      {isOpen && (
        <div className="absolute top-full inset-x-0 bg-surface border-b border-border shadow-[0_8px_16px_rgba(0,0,0,0.08)]">
          <div className={cn("flex py-4", GAP)} style={{ paddingLeft: layout?.left }}>
            {navMenu.map((section, index) => (
              // 목록의 너비를 메뉴에 맞춰야 뒤쪽 목록이 밀리지 않는다. 더 긴 이름은 밖으로 조금 넘긴다
              <div key={section.id} className="flex flex-col items-start shrink-0 gap-3" style={{ width: layout?.widths[index] }}>
                {getLinkGroups(section, location).map(({ title, links }) => (
                  <div key={title ?? section.id} className="min-w-full">
                    {title && <p className={cn("pb-1 text-sm font-semibold text-textSecondary", PADDING_X)}>{title}</p>}
                    <ul className="flex flex-col gap-1 list-none">
                      {links.map(({ label, to, isActive }) => (
                        <li key={to}>
                          <Link
                            to={to}
                            aria-current={isActive ? "page" : undefined}
                            onClick={close}
                            className={cn("block py-2 text-sm lg:text-base rounded-md whitespace-nowrap transition-colors hover:bg-brand-soft", PADDING_X, isActive ? "bg-brand-soft font-medium text-brand-ink" : "text-text")}
                          >
                            {label}
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
