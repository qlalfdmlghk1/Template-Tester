// 코드트리는 맞힌 문제를 "[Passed] 문제 이름 (82ms, 21MB)" 커밋으로 이 공개 레포에 올린다. 공개라 열쇠 없이 읽는다.
const COMMITS_URL = "https://api.github.com/repos/qlalfdmlghk1/Code-Tree/commits";
/** 계획을 시작한 날부터 센다. 그 전에 푼 문제를 다시 풀 때도 새로 제출한 것만 친다 */
const PLAN_START = "2026-12-26T20:00:00Z";
const PAGE_SIZE = 100;
const MAX_PAGES = 5;

export interface CodetreeSolve {
  title: string;
  /** epoch ms */
  solvedAt: number;
}

interface CommitResponse {
  commit: { message: string; author: { date: string } | null };
}

/** 맞힌 문제의 커밋이 아니면 null */
export function parseSolve({ commit }: CommitResponse): CodetreeSolve | null {
  const title = /^\[Passed\] (.+?)(?: \([\d.]+ms, [\d.]+MB\))?$/.exec(commit.message.split("\n")[0])?.[1];
  return title && commit.author ? { title, solvedAt: Date.parse(commit.author.date) } : null;
}

export async function fetchCodetreeSolves(): Promise<CodetreeSolve[]> {
  const solves: CodetreeSolve[] = [];
  for (let page = 1; page <= MAX_PAGES; page++) {
    const response = await fetch(`${COMMITS_URL}?since=${PLAN_START}&per_page=${PAGE_SIZE}&page=${page}`, { headers: { Accept: "application/vnd.github+json" } });
    if (!response.ok) throw new Error(`코드트리 레포를 읽지 못했어요. (${response.status})`);
    const commits = (await response.json()) as CommitResponse[];
    solves.push(...commits.flatMap((commit) => parseSolve(commit) ?? []));
    if (commits.length < PAGE_SIZE) break;
  }
  return solves;
}
