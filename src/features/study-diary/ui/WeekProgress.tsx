import { cn } from "@/shared/lib/cn";
import type { StudyArea } from "../model/routine";
import type { WeekProgressItem } from "../model/weekProgress";

const RADIUS = 28;
const LENGTH = 2 * Math.PI * RADIUS;

const RING_COLORS: Partial<Record<StudyArea, string>> = { coding: "text-hero", interview: "text-purple-400" };

/** 진한 색은 한 만큼, 연한 색은 오늘까지 할 만큼 */
function Ring({ done, total, target, area }: WeekProgressItem) {
  const getDash = (count: number) => `${Math.min(1, count / total) * LENGTH} ${LENGTH}`;
  const circle = { cx: 32, cy: 32, r: RADIUS, fill: "none", strokeWidth: 7 };
  return (
    <span className="relative flex items-center justify-center shrink-0 w-[72px] h-[72px]">
      <svg viewBox="0 0 64 64" aria-hidden="true" className={cn("absolute inset-0 -rotate-90", RING_COLORS[area])}>
        <circle {...circle} className="text-gray-100" stroke="currentColor" />
        {target > done && <circle {...circle} stroke="currentColor" opacity={0.35} strokeDasharray={getDash(target)} />}
        {done > 0 && <circle {...circle} stroke="currentColor" strokeLinecap="round" strokeDasharray={getDash(done)} />}
      </svg>
      <span className="text-sm text-textSecondary tabular-nums">
        <strong className="text-lg text-text">{done}</strong>/{total}
      </span>
    </span>
  );
}

function getNote({ done, total, target, unit }: WeekProgressItem): string {
  if (done >= total) return "다 했어요!";
  if (target === 0) return "주말에 해요";
  return done >= target ? "오늘 몫 끝" : `오늘 ${target - done}${unit} 더`;
}

/** 이번 주에 하기로 한 것을 얼마나 했는지 한 줄로 */
export function WeekProgress({ items, className }: { items: WeekProgressItem[]; className?: string }) {
  if (items.length === 0) return null;
  return (
    <section aria-label="이번 주 진도" className={className}>
      <ul className="grid grid-cols-3 gap-2 list-none">
        {items.map((item) => {
          const isBehind = item.done < item.target;
          return (
            <li key={item.label} className="flex flex-col sm:flex-row items-center gap-2 sm:gap-3 min-w-0 text-center sm:text-left">
              <Ring {...item} />
              <p className="min-w-0">
                <span className="block text-sm text-textSecondary">{item.label}</span>
                <span className={cn("block text-base font-bold whitespace-nowrap", isBehind ? "text-text" : item.target > 0 ? "text-primary" : "font-normal text-textSecondary")}>{getNote(item)}</span>
              </p>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
