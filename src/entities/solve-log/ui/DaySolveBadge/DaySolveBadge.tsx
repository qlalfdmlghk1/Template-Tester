import { cn } from "@/shared/lib/cn";
import { SOLVE_PLATFORMS } from "../../model/solve-log.type";
import type { SolveLog } from "../../model/solve-log.type";

interface DaySolveBadgeProps {
  logs: SolveLog[] | undefined;
}

/**
 * 달력 날짜 칸에 그 날 푼 문제 수를 표시한다.
 *
 * 색으로 플랫폼 구성을 나타낸다 — 한 곳에서만 풀었으면 그 플랫폼 색, 섞였으면 보라.
 * 칸이 좁아 텍스트를 더 넣기 어려우므로 상세는 title 속성으로 넘긴다.
 */
export default function DaySolveBadge({ logs }: DaySolveBadgeProps) {
  if (!logs || logs.length === 0) return null;

  const counts = SOLVE_PLATFORMS.map((platform) => ({
    ...platform,
    count: logs.filter((log) => log.platform === platform.value).length,
  })).filter(({ count }) => count > 0);
  const tone = counts.length === 1 ? counts[0].tone : "bg-purple-100 text-purple-700";

  return (
    <span
      title={counts.map(({ label, count }) => `${label} ${count}`).join(" · ")}
      className={cn("text-xs leading-none px-1.5 py-1 rounded-full font-medium", tone)}
    >
      {logs.length}
    </span>
  );
}
