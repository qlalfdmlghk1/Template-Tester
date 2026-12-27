import AppIcon from "@/shared/ui/atoms/AppIcon/AppIcon";
import type { CodingProblem } from "../model/codingPlan";

interface ProblemListProps {
  problems: CodingProblem[];
  solvedUrls?: ReadonlySet<string>;
}

/** 풀 코드트리 문제. 누르면 새 탭에서 그 문제가 열린다 */
export function ProblemList({ problems, solvedUrls }: ProblemListProps) {
  return (
    <ul className="mt-1.5 space-y-1 text-sm leading-snug list-none">
      {problems.map(({ title, minutes, url }) => (
        <li key={title}>
          <a href={url} target="_blank" rel="noreferrer" className="inline-block py-0.5 text-text underline underline-offset-4 decoration-gray-400 hover:decoration-current">
            {title}
          </a>{" "}
          {solvedUrls?.has(url) ? (
            <span className="inline-flex items-center gap-0.5 font-semibold whitespace-nowrap text-green-700">
              <AppIcon name="check" size={14} />
              풀었어요
            </span>
          ) : (
            <span className="tabular-nums whitespace-nowrap text-textSecondary">{minutes}분</span>
          )}
        </li>
      ))}
    </ul>
  );
}
