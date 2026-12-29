import AppProgressRing from "@/shared/ui/atoms/AppProgressRing/AppProgressRing";
import { cn } from "@/shared/lib/cn";
import type { MidItem } from "../model/horizon";
import type { StudyArea } from "../model/routine";

const RING_COLORS: Partial<Record<StudyArea, string>> = { coding: "text-hero", interview: "text-purple-400" };

interface ProgressTilesProps {
  label: string;
  items: MidItem[];
  className?: string;
}

/** 분야마다 얼마나 했는지 같은 크기의 칸에 동그라미로 보여준다 */
export function ProgressTiles({ label, items, className }: ProgressTilesProps) {
  return (
    <section aria-label={label} className={className}>
      <ul className={cn("grid gap-2 sm:gap-3 list-none", items.length > 3 ? "grid-cols-2 sm:grid-cols-4" : ["grid-cols-1", "grid-cols-2", "grid-cols-3"][items.length - 1])}>
        {items.map((item) => (
          <li key={item.label} className="flex flex-col items-center min-w-0 px-1 py-4 text-center rounded-md bg-gray-50">
            <p className="mb-3 text-base font-semibold text-text">{item.label}</p>
            {/* 진한 색은 한 만큼, 연한 색은 오늘까지 할 만큼 */}
            <AppProgressRing value={item.done} total={item.total} target={item.target} className={cn("w-16 h-16 min-[360px]:w-20 min-[360px]:h-20 sm:w-24 sm:h-24", RING_COLORS[item.area])}>
              {item.center ? (
                <strong className="text-base sm:text-lg leading-none text-text tabular-nums">{item.center}</strong>
              ) : (
                <>
                  <strong className="text-xl min-[360px]:text-2xl leading-none tracking-tight text-text tabular-nums">{item.done}</strong>
                  <span className="mt-1 text-xs leading-none text-textSecondary tabular-nums">/ {item.total}</span>
                </>
              )}
            </AppProgressRing>
            <p className={cn("mt-3 text-sm whitespace-nowrap", item.done < item.target ? "font-semibold text-text" : item.target > 0 ? "font-semibold text-primary" : "text-textSecondary")}>{item.note}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}
