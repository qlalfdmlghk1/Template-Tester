export interface CodingProblem {
  title: string;
  /** 코드트리에 적힌 예상 시간 */
  minutes: number;
  url: string;
}

export interface PlannedProblem extends CodingProblem {
  topic: string;
  /** 시간이 모자라면 빼도 되는 문제 */
  isOptional: boolean;
}

export const CODETREE_URL = "https://www.codetree.ai/ko/trails/complete";
/** 지원을 시작하기 전날. 이날까지 다 푸는 것이 목표다 */
export const CODING_END = "2027-02-19";

/** 풀 순서. 앞 유형이 뒤 유형에 쓰인다. 날짜는 정하지 않고 하루에 할 만큼씩 앞에서부터 꺼낸다 */
const TOPICS: { topic: string; problems: { title: string; minutes: number; slug: string; isOptional?: boolean }[] }[] = [
  {
    topic: "dx dy, 구간 칠하기",
    problems: [
      { title: "방향에 맞춰 이동", minutes: 16, slug: "intro-move-in-direction" },
      { title: "되돌아오기 2", minutes: 19, slug: "challenge-come-back-2" },
      { title: "격자 위의 편안한 상태", minutes: 28, slug: "challenge-comfortable-state-on-the-grid" },
      { title: "블럭쌓는 명령2", minutes: 12, slug: "intro-block-stacking-commands2", isOptional: true },
      { title: "최대로 겹치는 구간", minutes: 15, slug: "intro-maximum-overlapped-segments", isOptional: true },
      { title: "빙빙 돌며 수로 직사각형 채우기", minutes: 27, slug: "intro-snail-number-square" },
      { title: "이동경로상에 있는 모든 숫자 더하기", minutes: 46, slug: "test-add-all-the-numbers-on-the-path" },
      { title: "되돌아오기", minutes: 44, slug: "challenge-come-back" },
    ],
  },
  {
    topic: "완전탐색",
    problems: [
      { title: "1×3 안의 최대 동전 수", minutes: 7, slug: "intro-best-place-of-13" },
      { title: "모이자", minutes: 17, slug: "intro-gather" },
      { title: "구간 중 최대 합", minutes: 7, slug: "intro-max-sum-of-subarray" },
      { title: "G or H 3", minutes: 25, slug: "intro-G-or-H-3", isOptional: true },
      { title: "한 가지로 열리는 자물쇠", minutes: 12, slug: "intro-one-way-lock" },
      { title: "개발자의 능력 3", minutes: 9, slug: "intro-ability-of-developer-3", isOptional: true },
      { title: "야바위", minutes: 22, slug: "intro-ya-rock" },
      { title: "수 2배 후 하나 제거하기", minutes: 17, slug: "intro-multiply-two-and-remove-one-number", isOptional: true },
      { title: "특정 수와 근접한 합", minutes: 18, slug: "test-sum-close-to-particular-number" },
      { title: "밭의 높이를 고르게하기", minutes: 24, slug: "test-equalizing-the-height-of-the-field", isOptional: true },
      { title: "개발팀의 능력", minutes: 33, slug: "test-the-capabilities-of-the-development-team" },
    ],
  },
  {
    topic: "격자 시뮬레이션",
    problems: [
      { title: "최고의 33위치", minutes: 18, slug: "intro-best-place-of-33" },
      { title: "정수가 더 큰 인접한 곳으로 이동", minutes: 31, slug: "intro-move-to-larger-adjacent-cell" },
      { title: "컨베이어 벨트", minutes: 23, slug: "intro-conveyor-belt", isOptional: true },
      { title: "1차원 젠가", minutes: 24, slug: "intro-jenga-1d", isOptional: true },
      { title: "행복한 수열의 개수", minutes: 70, slug: "challenge-number-of-happy-sequence" },
    ],
  },
  {
    topic: "재귀, 백트래킹",
    problems: [
      { title: "1부터 특정 수까지의 합 2", minutes: 4, slug: "intro-sum-from-1-to-a-certain-number-2" },
      { title: "각 자리 숫자의 제곱", minutes: 6, slug: "intro-square-of-each-digit" },
      { title: "재귀함수를 이용한 피보나치 수", minutes: 4, slug: "intro-fibonacci-using-recursive-function" },
      { title: "K개 중에 1개를 N번 뽑기", minutes: 20, slug: "intro-n-permutations-of-k-with-repetition" },
      { title: "특정 조건에 맞게 K개 중에 1개를 N번 뽑기", minutes: 20, slug: "intro-n-permutations-of-k-with-repetition-under-constraint" },
      { title: "N개 중에 M개 뽑기", minutes: 20, slug: "intro-n-choose-m" },
      { title: "크기가 N인 순열", minutes: 8, slug: "intro-n-permutation" },
      { title: "수들의 합 최대화하기", minutes: 26, slug: "challenge-max-sum-of-numbers" },
      { title: "XOR 결과 최대 만들기", minutes: 28, slug: "challenge-max-of-xor" },
      { title: "2N개 중에 N개의 정수를 적절하게 고르기", minutes: 30, slug: "challenge-choose-n-out-of-2n-properly", isOptional: true },
      { title: "수들 중 최솟값 최대화하기", minutes: 19, slug: "test-maximin-of-numbers" },
    ],
  },
  {
    topic: "DFS",
    problems: [
      { title: "그래프 탐색", minutes: 29, slug: "intro-graph-traversal" },
      { title: "두 방향 탈출 가능 여부 판별하기", minutes: 24, slug: "intro-determine-escapableness-with-2-ways" },
      { title: "마을 구분하기", minutes: 44, slug: "challenge-seperate-village" },
      { title: "뿌요뿌요", minutes: 51, slug: "test-puyo-puyo" },
    ],
  },
  {
    topic: "BFS",
    problems: [
      { title: "네 방향 탈출 가능 여부 판별하기", minutes: 25, slug: "intro-determine-escapableness-with-4-ways" },
      { title: "갈 수 있는 곳들", minutes: 35, slug: "challenge-places-can-go" },
      { title: "최소 경로로 탈출하기", minutes: 20, slug: "intro-escape-with-min-distance" },
      { title: "나이트", minutes: 26, slug: "challenge-knight-movements" },
      { title: "상한 귤", minutes: 53, slug: "test-oranges-have-gone-bad" },
    ],
  },
  {
    topic: "DP 기초",
    problems: [
      { title: "피보나치 수", minutes: 7, slug: "intro-fibonacci-number" },
      { title: "계단 오르기", minutes: 20, slug: "challenge-climbing-stairs" },
      { title: "사각형 채우기", minutes: 13, slug: "challenge-rectangle-fill", isOptional: true },
      { title: "정수 사각형 최대 합", minutes: 19, slug: "intro-maximum-sum-path-in-square" },
      { title: "동전 거슬러주기", minutes: 25, slug: "intro-coin-change" },
      { title: "최대 증가 부분 수열", minutes: 25, slug: "intro-longest-increasing-subsequence" },
    ],
  },
];

export const PLANNED_PROBLEMS: PlannedProblem[] = TOPICS.flatMap(({ topic, problems }) =>
  problems.map(({ title, minutes, slug, isOptional = false }) => ({ title, minutes, url: `${CODETREE_URL}/curated-cards/${slug}`, topic, isOptional })),
);

const normalize = (title: string) => title.toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");

/** 제출한 문제 이름으로 계획에 있는 문제를 찾는다 */
export function getSolvedUrls(titles: string[]): Set<string> {
  const solved = new Set(titles.map(normalize));
  return new Set(PLANNED_PROBLEMS.filter(({ title }) => solved.has(normalize(title))).map(({ url }) => url));
}

export interface CodingState {
  /** 앞으로 풀 문제를 순서대로 */
  line: PlannedProblem[];
  /** 정답을 보고 체크만 한 문제. 최근에 본 것이 뒤에 온다 */
  wrong: PlannedProblem[];
}

interface CodingStateSource {
  /** 오늘 할 일에서 뺄, 이미 푼 문제 */
  solvedUrls: ReadonlySet<string>;
  /** 제출했는지 알 수 있는지. 모르면 오답도 정하지 않는다 */
  isKnown: boolean;
  /** 풀었거나 정답을 보고 체크한 문제를 체크한 순서로 */
  checkedUrls: string[];
  skippedUrls: ReadonlySet<string>;
}

export function getCodingState({ solvedUrls, isKnown, checkedUrls, skippedUrls }: CodingStateSource): CodingState {
  const checked = new Set(checkedUrls);
  const wrong = isKnown ? [...checked].flatMap((url) => PLANNED_PROBLEMS.filter((problem) => problem.url === url && !solvedUrls.has(url))) : [];
  return { line: PLANNED_PROBLEMS.filter(({ url }) => !solvedUrls.has(url) && !checked.has(url) && !skippedUrls.has(url)), wrong };
}

/** 이보다 오래 걸리는 문제는 평일에 건너뛰고 토요일까지 남겨 둔다 */
export const WEEKDAY_MAX_MINUTES = 45;

/** 정한 시간에 들어가는 만큼 앞에서부터 꺼낸다. 시간을 절반 넘게 채웠으면 다음 유형으로 넘어가지 않는다 */
export function pickProblems(line: PlannedProblem[], minutes: number, maxEach = Infinity): PlannedProblem[] {
  const short = line.filter((problem) => problem.minutes <= maxEach);
  const picked: PlannedProblem[] = [];
  let used = 0;
  for (const problem of short.length > 0 ? short : line) {
    const isNextTopic = picked.length > 0 && problem.topic !== picked[0].topic;
    if (picked.length > 0 && (used + problem.minutes > minutes || (isNextTopic && used >= minutes / 2))) break;
    picked.push(problem);
    used += problem.minutes;
  }
  return picked;
}
