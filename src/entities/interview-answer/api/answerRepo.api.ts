// 비공개 레포의 면접 답변 파일을 읽고 쓴다. 열쇠(토큰)는 본인만 읽을 수 있는 설정 문서에 두어 모든 기기에서 같이 쓴다.

import { deleteField, doc, getDoc, setDoc } from "firebase/firestore";
import { db } from "@/shared/api/firebase";

const GITHUB_API = "https://api.github.com";

export interface AnswerRepo {
  owner: string;
  repo: string;
  token: string;
}

export interface RepoFile {
  text: string;
  sha: string;
}

export class AnswerRepoError extends Error {
  readonly status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "AnswerRepoError";
    this.status = status;
  }
}

// 본인만 읽고 쓸 수 있는 설정 문서(문서 ID = uid). 코테 달력의 레포 목록과 같은 문서를 쓴다
const SETTINGS = "calendarSettings";
/** 열쇠를 기기에만 두던 때의 저장 위치 */
const getStorageKey = (userId: string) => `build-up:answer-repo:${userId}`;

function toAnswerRepo(raw: Partial<AnswerRepo> | null | undefined): AnswerRepo | null {
  return raw?.owner && raw.repo && raw.token ? { owner: raw.owner, repo: raw.repo, token: raw.token } : null;
}

function loadLocalRepo(userId: string): AnswerRepo | null {
  try {
    return toAnswerRepo(JSON.parse(localStorage.getItem(getStorageKey(userId)) ?? "null"));
  } catch {
    return null;
  }
}

/** 계정에 저장하거나(null이면 지우고), 기기에 남은 옛 열쇠를 지운다 */
export async function saveAnswerRepo(userId: string, repo: AnswerRepo | null): Promise<void> {
  await setDoc(doc(db, SETTINGS, userId), { answerRepo: repo ?? deleteField() }, { merge: true });
  localStorage.removeItem(getStorageKey(userId));
}

/** 계정에 저장한 연결을 읽는다. 이 기기에만 있던 열쇠는 계정으로 옮긴다 */
export async function loadAnswerRepo(userId: string): Promise<AnswerRepo | null> {
  const local = loadLocalRepo(userId);
  try {
    const saved = toAnswerRepo((await getDoc(doc(db, SETTINGS, userId))).data()?.answerRepo);
    if (saved) {
      if (local) localStorage.removeItem(getStorageKey(userId));
      return saved;
    }
  } catch (cause) {
    console.error("레포 연결 읽기 실패:", cause);
    return local;
  }
  // 옮기지 못해도 이 기기에서는 계속 쓰고, 다음에 열 때 다시 옮긴다
  if (local) saveAnswerRepo(userId, local).catch((cause) => console.error("레포 연결 옮기기 실패:", cause));
  return local;
}

function getErrorMessage(status: number): string {
  if (status === 401) return "GitHub 열쇠가 틀렸거나 기한이 지났어요. 새로 만들어 넣어 주세요.";
  if (status === 403) return "이 열쇠로는 할 수 없어요. Contents 권한이 Read and write인지 확인해 주세요.";
  if (status === 404) return "레포를 찾지 못했어요. 이름과, 열쇠에 이 레포를 골랐는지 확인해 주세요.";
  return `GitHub에 연결하지 못했어요. (${status})`;
}

async function request({ owner, repo, token }: AnswerRepo, path: string, init?: RequestInit): Promise<Response> {
  const url = `${GITHUB_API}/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/contents/${encodeURIComponent(path)}`;
  const response = await fetch(url, { ...init, cache: "no-store", headers: { Accept: "application/vnd.github+json", Authorization: `Bearer ${token}` } });
  if (!response.ok) throw new AnswerRepoError(getErrorMessage(response.status), response.status);
  return response;
}

function decode(content: string): string {
  return new TextDecoder().decode(Uint8Array.from(atob(content.replace(/\s/g, "")), (char) => char.charCodeAt(0)));
}

function encode(text: string): string {
  let binary = "";
  new TextEncoder().encode(text).forEach((byte) => (binary += String.fromCharCode(byte)));
  return btoa(binary);
}

export async function readRepoFile(repo: AnswerRepo, path: string): Promise<RepoFile> {
  const body = (await (await request(repo, path)).json()) as { content: string; sha: string };
  return { text: decode(body.content), sha: body.sha };
}

/** 커밋 하나로 저장한다. 그사이 파일이 바뀌었으면 409로 실패한다 */
export async function writeRepoFile(repo: AnswerRepo, path: string, { text, sha }: RepoFile, message: string): Promise<void> {
  await request(repo, path, { method: "PUT", body: JSON.stringify({ message, content: encode(text), sha }) });
}
