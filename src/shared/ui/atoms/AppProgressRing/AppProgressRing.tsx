import type { ReactNode } from "react";
import { cn } from "@/shared/lib/cn";

const RADIUS = 28;
const LENGTH = 2 * Math.PI * RADIUS;

interface AppProgressRingProps {
  value: number;
  total: number;
  /** 지금까지 해 둘 만큼. 연한 색으로 보인다 */
  target?: number;
  /** 색(text-*)과 크기(w-*, h-*) */
  className?: string;
  /** 가운데에 넣을 것. 화면을 못 보는 사람에게도 이 글이 읽힌다 */
  children: ReactNode;
}

/** 얼마나 했는지 보여주는 동그라미. 숫자는 가운데에 직접 넣는다 */
export default function AppProgressRing({ value, total, target = 0, className, children }: AppProgressRingProps) {
  const getDash = (count: number) => `${(total > 0 ? Math.min(1, count / total) : 0) * LENGTH} ${LENGTH}`;
  const circle = { cx: 32, cy: 32, r: RADIUS, fill: "none", strokeWidth: 6, stroke: "currentColor" };
  return (
    <span className={cn("relative flex flex-col items-center justify-center shrink-0 w-20 h-20 text-hero", className)}>
      <svg viewBox="0 0 64 64" aria-hidden="true" className="absolute inset-0 -rotate-90">
        <circle {...circle} className="text-gray-200" />
        {target > value && <circle {...circle} opacity={0.35} strokeDasharray={getDash(target)} />}
        {value > 0 && <circle {...circle} data-ring="value" strokeLinecap="round" strokeDasharray={getDash(value)} />}
      </svg>
      {children}
    </span>
  );
}
