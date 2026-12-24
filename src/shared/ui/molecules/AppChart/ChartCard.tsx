import type { ReactNode } from "react";

interface ChartCardProps {
  title: string;
  /** 제목 아래 한 줄 — 숫자 요약이나 색의 뜻 */
  description?: ReactNode;
  children: ReactNode;
}

/** 차트 하나를 담는 카드 */
export function ChartCard({ title, description, children }: ChartCardProps) {
  return (
    <section aria-label={title} className="min-w-0 p-5 bg-surface rounded-lg shadow-card">
      <h2 className="text-lg font-bold tracking-tight text-text">{title}</h2>
      {description && <p className="mt-1 text-sm text-textSecondary">{description}</p>}
      <div className="mt-4">{children}</div>
    </section>
  );
}
