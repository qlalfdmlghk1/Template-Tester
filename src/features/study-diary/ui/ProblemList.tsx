import type { CodingProblem } from "../model/codingPlan";

/** 풀 코드트리 문제. 누르면 새 탭에서 그 문제가 열린다 */
export function ProblemList({ problems }: { problems: CodingProblem[] }) {
  return (
    <ul className="mt-1.5 space-y-1 text-sm leading-snug list-none">
      {problems.map(({ title, minutes, url }) => (
        <li key={title}>
          <a href={url} target="_blank" rel="noreferrer" className="inline-block py-0.5 text-text underline underline-offset-4 decoration-gray-400 hover:decoration-current">
            {title}
          </a>{" "}
          <span className="tabular-nums whitespace-nowrap text-textSecondary">{minutes}분</span>
        </li>
      ))}
    </ul>
  );
}
