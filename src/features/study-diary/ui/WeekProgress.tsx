import { cn } from "@/shared/lib/cn";
import type { WeekProgressItem } from "../model/weekProgress";
import { getArea } from "./planStyle";

function getNote({ done, total, target, unit }: WeekProgressItem): string {
  if (done >= total) return "이번 주 것을 다 했어요";
  if (target === 0) return "아직 할 날이 아니에요";
  return done >= target ? "오늘 것까지 했어요" : `오늘까지 ${target}${unit}, ${target - done}${unit} 남았어요`;
}

/** 이번 주에 하기로 한 것을 얼마나 했는지. 세로줄은 오늘까지 해 둘 자리다 */
export function WeekProgress({ items, className }: { items: WeekProgressItem[]; className?: string }) {
  if (items.length === 0) return null;
  return (
    <section aria-label="이번 주 진도" className={className}>
      <h3 className="text-base font-bold text-text">이번 주 진도</h3>
      <ul className="flex flex-col gap-4 mt-3 list-none">
        {items.map((item) => {
          const { label, area, unit, done, total, target } = item;
          return (
            <li key={label}>
              <p className="flex justify-between gap-3 text-base text-text">
                <span className="min-w-0">{label}</span>
                <span className="shrink-0 tabular-nums">
                  <strong>{done}</strong>
                  <span className="text-textSecondary">
                    /{total}
                    {unit}
                  </span>
                </span>
              </p>
              <div aria-hidden="true" className="relative h-3 mt-1.5 rounded-full bg-gray-100">
                <span className={cn("absolute inset-y-0 left-0 rounded-full", getArea(area).bar)} style={{ width: `${Math.min(100, (done / total) * 100)}%` }} />
                {target > 0 && target < total && <span className="absolute -inset-y-1 w-0.5 bg-text" style={{ left: `${(target / total) * 100}%` }} />}
              </div>
              <p className="mt-1.5 text-sm text-textSecondary">{getNote(item)}</p>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
