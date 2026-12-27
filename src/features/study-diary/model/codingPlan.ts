/** 코드트리 문제 하나 */
interface CodetreeProblem {
  title: string;
  /** 코드트리에 적힌 예상 시간 */
  minutes: number;
  slug: string;
}

export interface CodingProblem {
  title: string;
  minutes: number;
  url: string;
}

interface CodingWeek {
  monday: string;
  topic: string;
  /** 평일에 풀 문제를 코테 하는 순서대로. 세 번째는 막힌 문제가 없을 때 푼다 */
  sets: CodetreeProblem[][];
  /** 토요일에 시간을 재고 푼다 */
  saturday: CodetreeProblem[];
}

export const CODETREE_URL = "https://www.codetree.ai/ko/trails/complete";

/** 지원을 시작하는 2월 20일 전까지. 문제가 비어 있으면 밀린 문제를 푼다 */
const CODING_WEEKS: CodingWeek[] = [
  {
    monday: "2026-12-28",
    topic: "dx dy, 구간 칠하기",
    sets: [
      [{ title: "방향에 맞춰 이동", minutes: 16, slug: "intro-move-in-direction" }, { title: "되돌아오기 2", minutes: 19, slug: "challenge-come-back-2" }],
      [{ title: "격자 위의 편안한 상태", minutes: 28, slug: "challenge-comfortable-state-on-the-grid" }],
      [{ title: "블럭쌓는 명령2", minutes: 12, slug: "intro-block-stacking-commands2" }, { title: "최대로 겹치는 구간", minutes: 15, slug: "intro-maximum-overlapped-segments" }],
      [{ title: "빙빙 돌며 수로 직사각형 채우기", minutes: 27, slug: "intro-snail-number-square" }],
    ],
    saturday: [{ title: "이동경로상에 있는 모든 숫자 더하기", minutes: 46, slug: "test-add-all-the-numbers-on-the-path" }, { title: "되돌아오기", minutes: 44, slug: "challenge-come-back" }],
  },
  {
    monday: "2027-01-04",
    topic: "완전탐색",
    sets: [
      [{ title: "1×3 안의 최대 동전 수", minutes: 7, slug: "intro-best-place-of-13" }, { title: "모이자", minutes: 17, slug: "intro-gather" }],
      [{ title: "구간 중 최대 합", minutes: 7, slug: "intro-max-sum-of-subarray" }, { title: "G or H 3", minutes: 25, slug: "intro-G-or-H-3" }],
      [{ title: "한 가지로 열리는 자물쇠", minutes: 12, slug: "intro-one-way-lock" }, { title: "개발자의 능력 3", minutes: 9, slug: "intro-ability-of-developer-3" }],
      [{ title: "야바위", minutes: 22, slug: "intro-ya-rock" }, { title: "수 2배 후 하나 제거하기", minutes: 17, slug: "intro-multiply-two-and-remove-one-number" }],
    ],
    saturday: [{ title: "특정 수와 근접한 합", minutes: 18, slug: "test-sum-close-to-particular-number" }, { title: "밭의 높이를 고르게하기", minutes: 24, slug: "test-equalizing-the-height-of-the-field" }, { title: "개발팀의 능력", minutes: 33, slug: "test-the-capabilities-of-the-development-team" }],
  },
  {
    monday: "2027-01-11",
    topic: "격자 시뮬레이션",
    sets: [
      [{ title: "최고의 33위치", minutes: 18, slug: "intro-best-place-of-33" }],
      [{ title: "정수가 더 큰 인접한 곳으로 이동", minutes: 31, slug: "intro-move-to-larger-adjacent-cell" }],
      [{ title: "컨베이어 벨트", minutes: 23, slug: "intro-conveyor-belt" }],
      [{ title: "1차원 젠가", minutes: 24, slug: "intro-jenga-1d" }],
    ],
    saturday: [{ title: "행복한 수열의 개수", minutes: 70, slug: "challenge-number-of-happy-sequence" }],
  },
  {
    monday: "2027-01-18",
    topic: "재귀, 백트래킹",
    sets: [
      [{ title: "1부터 특정 수까지의 합 2", minutes: 4, slug: "intro-sum-from-1-to-a-certain-number-2" }, { title: "각 자리 숫자의 제곱", minutes: 6, slug: "intro-square-of-each-digit" }, { title: "재귀함수를 이용한 피보나치 수", minutes: 4, slug: "intro-fibonacci-using-recursive-function" }],
      [{ title: "K개 중에 1개를 N번 뽑기", minutes: 20, slug: "intro-n-permutations-of-k-with-repetition" }, { title: "특정 조건에 맞게 K개 중에 1개를 N번 뽑기", minutes: 20, slug: "intro-n-permutations-of-k-with-repetition-under-constraint" }],
      [{ title: "N개 중에 M개 뽑기", minutes: 20, slug: "intro-n-choose-m" }],
      [{ title: "크기가 N인 순열", minutes: 8, slug: "intro-n-permutation" }, { title: "수들의 합 최대화하기", minutes: 26, slug: "challenge-max-sum-of-numbers" }],
    ],
    saturday: [{ title: "XOR 결과 최대 만들기", minutes: 28, slug: "challenge-max-of-xor" }, { title: "2N개 중에 N개의 정수를 적절하게 고르기", minutes: 30, slug: "challenge-choose-n-out-of-2n-properly" }, { title: "수들 중 최솟값 최대화하기", minutes: 19, slug: "test-maximin-of-numbers" }],
  },
  {
    monday: "2027-01-25",
    topic: "DFS",
    sets: [
      [{ title: "그래프 탐색", minutes: 29, slug: "intro-graph-traversal" }],
      [{ title: "두 방향 탈출 가능 여부 판별하기", minutes: 24, slug: "intro-determine-escapableness-with-2-ways" }],
      [],
      [{ title: "마을 구분하기", minutes: 44, slug: "challenge-seperate-village" }],
    ],
    saturday: [{ title: "뿌요뿌요", minutes: 51, slug: "test-puyo-puyo" }],
  },
  {
    monday: "2027-02-01",
    topic: "BFS",
    sets: [
      [{ title: "네 방향 탈출 가능 여부 판별하기", minutes: 25, slug: "intro-determine-escapableness-with-4-ways" }],
      [{ title: "갈 수 있는 곳들", minutes: 35, slug: "challenge-places-can-go" }],
      [],
      [{ title: "최소 경로로 탈출하기", minutes: 20, slug: "intro-escape-with-min-distance" }],
    ],
    saturday: [{ title: "나이트", minutes: 26, slug: "challenge-knight-movements" }, { title: "상한 귤", minutes: 53, slug: "test-oranges-have-gone-bad" }],
  },
  {
    monday: "2027-02-08",
    topic: "밀린 문제",
    sets: [
      [],
      [],
      [],
      [],
    ],
    saturday: [],
  },
  {
    monday: "2027-02-15",
    topic: "DP 기초",
    sets: [
      [{ title: "피보나치 수", minutes: 7, slug: "intro-fibonacci-number" }, { title: "계단 오르기", minutes: 20, slug: "challenge-climbing-stairs" }],
      [{ title: "사각형 채우기", minutes: 13, slug: "challenge-rectangle-fill" }, { title: "정수 사각형 최대 합", minutes: 19, slug: "intro-maximum-sum-path-in-square" }],
      [{ title: "동전 거슬러주기", minutes: 25, slug: "intro-coin-change" }],
      [{ title: "최대 증가 부분 수열", minutes: 25, slug: "intro-longest-increasing-subsequence" }],
    ],
    saturday: [],
  },
];

export interface CodingPlan {
  topic: string;
  sets: CodingProblem[][];
  saturday: CodingProblem[];
}

const toProblem = ({ title, minutes, slug }: CodetreeProblem): CodingProblem => ({ title, minutes, url: `${CODETREE_URL}/curated-cards/${slug}` });

/** 그 주에 풀 코드트리 문제. 정해 두지 않은 주는 null */
export function getCodingPlan(monday: string): CodingPlan | null {
  const week = CODING_WEEKS.find((item) => item.monday === monday);
  return week ? { topic: week.topic, sets: week.sets.map((set) => set.map(toProblem)), saturday: week.saturday.map(toProblem) } : null;
}

/** 막힌 문제를 다시 푸는 순서. 여기 둔 문제는 막힌 게 없을 때만 풀어서 밀린 것으로 치지 않는다 */
export const RETRY_INDEX = 2;

const ALL_PROBLEMS = CODING_WEEKS.flatMap(({ sets, saturday }) => [...sets.flat(), ...saturday]).map(toProblem);

export const PLANNED_PROBLEM_COUNT = ALL_PROBLEMS.length;

const normalize = (title: string) => title.toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");

/** 제출한 문제 이름으로 계획에 있는 문제를 찾는다 */
export function getSolvedUrls(titles: string[]): Set<string> {
  const solved = new Set(titles.map(normalize));
  return new Set(ALL_PROBLEMS.filter(({ title }) => solved.has(normalize(title))).map(({ url }) => url));
}

/** 풀 차례가 지났는데 아직 혼자 풀어 제출하지 않은 문제. codingCount는 그 주에 코테를 한 횟수 */
export function getUnsolvedProblems(monday: string, codingCount: number, isSaturdayOver: boolean, solvedUrls: ReadonlySet<string>): CodingProblem[] {
  return CODING_WEEKS.filter((week) => week.monday <= monday)
    .flatMap(({ monday: start, sets, saturday }) => {
      const isPast = start < monday;
      const assigned = sets.filter((_, index) => index !== RETRY_INDEX && (isPast || index < codingCount)).flat();
      return isPast || isSaturdayOver ? [...assigned, ...saturday] : assigned;
    })
    .map(toProblem)
    .filter(({ url }) => !solvedUrls.has(url));
}

/** 정한 시간에 들어가는 만큼씩 묶는다. 한 문제가 더 길면 그것만 넣는다 */
export function chunkProblems(problems: CodingProblem[], minutes: number): CodingProblem[][] {
  const chunks: CodingProblem[][] = [];
  let left = 0;
  problems.forEach((problem) => {
    if (chunks.length === 0 || problem.minutes > left) {
      chunks.push([]);
      left = minutes;
    }
    chunks[chunks.length - 1].push(problem);
    left -= problem.minutes;
  });
  return chunks;
}
