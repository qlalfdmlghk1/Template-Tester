import type { ReactNode } from "react";

interface ActionBarProps {
  /** 약한 동작. 왼쪽에 둔다 */
  start?: ReactNode;
  /** 중요한 동작. 오른쪽에 두고 맨 끝이 가장 중요하다. 폰에서는 남는 폭을 채운다 */
  children: ReactNode;
}

/** 카드 아래 버튼 줄. 면접 화면의 버튼 자리를 한 가지로 맞춘다 */
export function ActionBar({ start, children }: ActionBarProps) {
  return (
    // 좁아서 줄이 나뉘면 중요한 동작이 위로 온다
    <div className="flex flex-wrap-reverse items-center gap-2 mt-5 pt-4 border-t border-border">
      {start}
      <div className="flex flex-1 justify-end gap-2 [&>*]:flex-1 sm:[&>*]:flex-none sm:[&>*]:min-w-[104px]">{children}</div>
    </div>
  );
}
