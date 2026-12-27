import { cn } from "@/shared/lib/cn";
import type { DayPlanTask } from "../model/routine";
import { ProblemList } from "./ProblemList";
import { getArea } from "./planStyle";

/** 할 일 하나를 분야 색으로 보여준다 */
export function TaskCard({ task, solvedUrls }: { task: DayPlanTask; solvedUrls?: ReadonlySet<string> }) {
  const { label, card, text } = getArea(task.area);
  const tag = task.area ? label : task.tag;
  return (
    <li className={cn("px-3.5 py-3 rounded-md", card)}>
      {tag && (
        <span className={cn("flex justify-between gap-2 mb-1 text-sm font-semibold whitespace-nowrap", text)}>
          {tag}
          {task.minutes !== null && <span className="tabular-nums">{task.minutes}분</span>}
        </span>
      )}
      <span className="block text-base font-semibold leading-snug text-text">{task.label}</span>
      {task.detail && <span className="block mt-1 text-sm leading-snug text-textSecondary">{task.detail}</span>}
      {task.problems && <ProblemList problems={task.problems} solvedUrls={solvedUrls} />}
    </li>
  );
}
