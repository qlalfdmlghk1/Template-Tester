import type { ReactNode } from "react";

/** 헤더는 화면을 열자마자 보여야 해서, 따로 불러오는 AppIcon 대신 바로 그린다 */
function LineIcon({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {children}
    </svg>
  );
}

export const SunIcon = () => (
  <LineIcon>
    <path d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z" />
  </LineIcon>
);

export const MoonIcon = () => (
  <LineIcon>
    <path d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z" />
  </LineIcon>
);

export const MenuIcon = () => (
  <LineIcon>
    <path d="M4 6h16M4 12h16M4 18h16" />
  </LineIcon>
);

export const ChevronIcon = ({ className }: { className?: string }) => (
  <LineIcon className={className}>
    <path d="M19 9l-7 7-7-7" />
  </LineIcon>
);
