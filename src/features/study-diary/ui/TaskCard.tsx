import AppIcon from "@/shared/ui/atoms/AppIcon/AppIcon";
import { cn } from "@/shared/lib/cn";
import type { DayPlanTask } from "../model/routine";
import { ProblemList } from "./ProblemList";
import { getArea } from "./planStyle";

/** 한 것은 카드마다 같은 자리에 표시한다. 요일을 옆으로 늘어놓으면 칸이 좁아 체크만 보인다 */
export function DoneTag() {
  return (
    <span className="flex items-center gap-1 ml-auto">
      <span className="lg:flex lg:items-center lg:justify-center lg:w-5 lg:h-5 lg:rounded-full lg:bg-hero lg:text-hero-ink">
        <AppIcon name="check" size={14} />
      </span>
      <span className="lg:sr-only">했어요</span>
    </span>
  );
}

/** 할 일 하나를 분야 색으로 보여준다 */
export function TaskCard({ task, isDone = false, solvedUrls }: { task: DayPlanTask; isDone?: boolean; solvedUrls?: ReadonlySet<string> }) {
  const { label, card, text, icon } = getArea(task.area);
  const tag = task.area ? label : task.tag;
  return (
    <li className={cn("px-3.5 py-3 rounded-md", card)}>
      {(tag || isDone) && (
        <span className={cn("flex justify-between gap-2 mb-1 text-sm font-semibold whitespace-nowrap", text)}>
          <span className="flex items-center gap-1.5">
            {tag && <AppIcon name={icon} size={16} />}
            {tag}
          </span>
          {isDone ? <DoneTag /> : task.minutes !== null && <span className="tabular-nums">{task.minutes}분</span>}
        </span>
      )}
      <span className="block text-base font-semibold leading-snug text-text">{task.label}</span>
      {task.detail && <span className="block mt-1 text-sm leading-snug text-textSecondary">{task.detail}</span>}
      {task.problems && <ProblemList problems={task.problems} solvedUrls={solvedUrls} />}
    </li>
  );
}
