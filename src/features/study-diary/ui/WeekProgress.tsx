import AppProgressRing from "@/shared/ui/atoms/AppProgressRing/AppProgressRing";
import { cn } from "@/shared/lib/cn";
import type { StudyArea } from "../model/routine";
import type { WeekProgressItem } from "../model/weekProgress";

const RING_COLORS: Partial<Record<StudyArea, string>> = { coding: "text-hero", interview: "text-purple-400" };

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
      <ul className="grid gap-2 sm:gap-3 list-none" style={{ gridTemplateColumns: `repeat(${items.length}, minmax(0, 1fr))` }}>
        {items.map((item) => {
          const isBehind = item.done < item.target;
          return (
            <li key={item.label} className="flex flex-col items-center min-w-0 px-1 py-4 text-center rounded-md bg-gray-50">
              <p className="mb-3 text-base font-semibold text-text">{item.label}</p>
              {/* 진한 색은 한 만큼, 연한 색은 오늘까지 할 만큼 */}
              <AppProgressRing value={item.done} total={item.total} target={item.target} className={cn("w-16 h-16 min-[360px]:w-20 min-[360px]:h-20 sm:w-24 sm:h-24", RING_COLORS[item.area])}>
                <strong className="text-xl min-[360px]:text-2xl leading-none tracking-tight text-text tabular-nums">{item.done}</strong>
                <span className="mt-1 text-xs leading-none text-textSecondary tabular-nums">/ {item.total}</span>
              </AppProgressRing>
              <p className={cn("mt-3 text-sm whitespace-nowrap", isBehind ? "font-semibold text-text" : item.target > 0 ? "font-semibold text-primary" : "text-textSecondary")}>{getNote(item)}</p>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
