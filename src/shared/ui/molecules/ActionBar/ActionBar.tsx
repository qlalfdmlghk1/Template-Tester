import type { ReactNode } from "react";
import { cn } from "@/shared/lib/cn";

export interface ActionBarProps {
  /** 버튼들. 맨 끝이 가장 중요한 동작이다 */
  children: ReactNode;
  /** 위에 선을 그어 내용과 나눈다 */
  hasDivider?: boolean;
  className?: string;
}

/** 카드나 폼 맨 아래의 버튼 줄. 버튼이 폭을 똑같이 나눠 채운다. 글자가 길어 안 들어가면 줄을 나누고 중요한 버튼이 위로 온다 */
export default function ActionBar({ children, hasDivider = false, className }: ActionBarProps) {
  return <div className={cn("flex flex-wrap-reverse gap-2 [&>*]:flex-[1_1_0] [&>*]:min-w-fit [&>*]:!px-2", hasDivider && "pt-4 border-t border-border", className)}>{children}</div>;
}
