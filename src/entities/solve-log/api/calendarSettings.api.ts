// calendarSettings 컬렉션 — 문서 ID = uid
//
// 연동한 GitHub 저장소 경로와 마지막 동기화 시각을 담는다.
// 저장소마다 lastSyncedAt을 두며, 증분 동기화의 `since` 기준이 된다.

import { doc, getDoc, setDoc, Timestamp } from "firebase/firestore";
import { db, auth } from "@/shared/api/firebase";
import type { SyncedRepo } from "../model/solve-log.type";

const COLLECTION = "calendarSettings";

interface RepoDocument {
  owner: string;
  repo: string;
  lastSyncedAt: Timestamp | null;
}

/** 연동한 저장소 목록. 하나만 연동하던 때의 문서(repoOwner·repoName)도 읽는다 */
export async function getSyncedRepos(): Promise<SyncedRepo[]> {
  const user = auth.currentUser;
  if (!user) return [];

  const snapshot = await getDoc(doc(db, COLLECTION, user.uid));
  if (!snapshot.exists()) return [];

  const data = snapshot.data();
  const repos: RepoDocument[] =
    data.repos ?? (data.repoOwner && data.repoName ? [{ owner: data.repoOwner, repo: data.repoName, lastSyncedAt: data.lastSyncedAt ?? null }] : []);

  return repos.map(({ owner, repo, lastSyncedAt }) => ({ owner, repo, lastSyncedAt: lastSyncedAt?.toDate() ?? null }));
}

export async function saveSyncedRepos(repos: SyncedRepo[]): Promise<void> {
  const user = auth.currentUser;
  if (!user) throw new Error("로그인이 필요해요.");

  // 같은 문서에 면접 답변 레포 연결(answerRepo)도 있어 repos만 바꾼다
  await setDoc(
    doc(db, COLLECTION, user.uid),
    {
      repos: repos.map(({ owner, repo, lastSyncedAt }) => ({
        owner,
        repo,
        lastSyncedAt: lastSyncedAt ? Timestamp.fromDate(lastSyncedAt) : null,
      })),
    },
    { merge: true },
  );
}

/** 같은 저장소인지 — GitHub 경로는 대소문자를 가리지 않는다 */
export function isSameRepo(a: { owner: string; repo: string }, b: { owner: string; repo: string }): boolean {
  return `${a.owner}/${a.repo}`.toLowerCase() === `${b.owner}/${b.repo}`.toLowerCase();
}

/**
 * `owner/repo` 문자열 파싱.
 *
 * 전체 URL을 그대로 붙여넣는 경우가 흔해서 함께 받아준다.
 * 예: `qlalfdmlghk1/Algorism_Python`, `https://github.com/qlalfdmlghk1/Algorism_Python`
 */
export function parseRepoPath(input: string): { owner: string; repo: string } | null {
  const trimmed = input.trim().replace(/^https?:\/\/(www\.)?github\.com\//i, "");
  const segments = trimmed.replace(/\.git$/i, "").replace(/\/+$/, "").split("/");

  if (segments.length !== 2) return null;

  const [owner, repo] = segments;
  if (!owner || !repo) return null;

  return { owner, repo };
}
