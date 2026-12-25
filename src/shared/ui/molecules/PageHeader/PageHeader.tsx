import type { ReactNode } from "react";
import AppButton from "../../atoms/AppButton/AppButton";

interface PageHeaderProps {
  title: string;
  description?: string;
  /** 제목 오른쪽 버튼들. 좁은 폭에서는 다음 줄로 넘어간다 */
  actions?: ReactNode;
  /** 제목 위 뒤로 가기 */
  back?: { label: string; onClick: () => void };
}

export default function PageHeader({ title, description, actions, back }: PageHeaderProps) {
  return (
    <header className="mb-5 sm:mb-6">
      {back && (
        <AppButton variant="ghost" color="gray" size="sm" className="mb-1 -ml-3" onClick={back.onClick}>
          ← {back.label}
        </AppButton>
      )}
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3 min-h-[40px]">
        <h2 className="min-w-0 text-2xl md:text-[28px] leading-tight tracking-tight font-bold text-text m-0">{title}</h2>
        {actions}
      </div>
      {description && <p className="mt-1 text-sm sm:text-base text-textSecondary m-0">{description}</p>}
    </header>
  );
}
