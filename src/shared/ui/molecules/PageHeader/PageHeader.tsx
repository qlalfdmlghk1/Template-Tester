import type { ReactNode } from "react";
import { cn } from "@/shared/lib/cn";

interface PageHeaderProps {
  title: string;
  description?: string;
  actions?: ReactNode;
  /** 설명을 제목 바로 아래에 붙인다 */
  compact?: boolean;
}

export default function PageHeader({ title, description, actions, compact = false }: PageHeaderProps) {
  return (
    <div className="mb-4 sm:mb-6">
      {/* 좁은 폭에서 actions가 제목 옆에 억지로 눌리지 않고 다음 줄로 넘어가게 한다 */}
      <div
        className={cn(
          "flex flex-wrap items-center gap-x-4 gap-y-2",
          compact ? "mb-1" : "mb-2 sm:mb-4 min-h-[40px] sm:min-h-[48px]",
        )}
      >
        <h2 className="text-2xl md:text-[28px] leading-tight tracking-tight font-bold text-text m-0">{title}</h2>
        {actions}
      </div>
      {description && <p className="text-sm text-textSecondary m-0">{description}</p>}
    </div>
  );
}
