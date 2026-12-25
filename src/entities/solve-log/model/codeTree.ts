// CodeTree 자동 커밋 해석 — 순수 함수 계층
//
// CodeTree는 GitHub를 연동하면 채점을 통과할 때마다 아래 형태로 커밋한다.
//
//   메시지: [Passed] 작은 구슬의 이동 (82ms, 21MB)
//   경로:   trail2/작은 구슬의 이동/small-marble-movement.js
//           trail1/A/B 출력/a-divide-b.js   ← 제목의 "/"가 폴더로 갈라진다
//
// 코드 없이 푸는 개념 퀴즈(`[Passed] 해시 퀴즈`)는 시간·메모리가 없다.
// 코테 풀이 수가 부풀지 않도록 기록하지 않는다.

import { normalizeProblemTitle } from "./baekjoonHub";

const MESSAGE_PATTERN = /^\[Passed\]\s*(.+?)\s*\((\d+)\s*ms,\s*(\d+)\s*MB\)$/;
const TRAIL_PATTERN = /^trail(\d+)$/i;

export interface ParsedCodeTreeMessage {
  title: string;
  runtime: string;
  memory: string;
}

export interface CodeTreeIndexEntry {
  /** `Trail 2` */
  trail: string;
  /** 문제 폴더 경로. 안에 원문 링크가 든 README와 풀이가 있다 */
  path: string;
  /** 풀이 파일 확장자. 못 찾으면 null */
  language: string | null;
}

/** CodeTree 풀이 커밋이 아니면 null */
export function parseCodeTreeMessage(message: string): ParsedCodeTreeMessage | null {
  const match = message.split("\n")[0].trim().match(MESSAGE_PATTERN);
  if (!match) return null;

  const [, title, runtime, memory] = match;
  return { title, runtime: `${runtime} ms`, memory: `${memory} MB` };
}

/** 트리 경로 목록 → 정규화한 제목별 폴더와 언어 */
export function buildCodeTreeIndex(paths: Iterable<string>): Map<string, CodeTreeIndexEntry> {
  const index = new Map<string, CodeTreeIndexEntry>();

  for (const path of paths) {
    const segments = path.split("/");
    const trail = segments[0].match(TRAIL_PATTERN);
    if (!trail || segments.length < 3) continue;

    const fileName = segments[segments.length - 1];
    const key = normalizeProblemTitle(segments.slice(1, -1).join("/"));
    const entry = index.get(key) ?? { trail: `Trail ${trail[1]}`, path: segments.slice(0, -1).join("/"), language: null };

    if (!entry.language && fileName.toLowerCase() !== "readme.md" && fileName.includes(".")) {
      entry.language = fileName.slice(fileName.lastIndexOf(".") + 1).toLowerCase();
    }
    index.set(key, entry);
  }

  return index;
}
