// 비공개 레포의 면접 답변 파일을 읽고 쓴다. 열쇠(토큰)는 이 기기에만 두고 서버나 Firestore로 보내지 않는다.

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

const getStorageKey = (userId: string) => `build-up:answer-repo:${userId}`;

export function loadAnswerRepo(userId: string): AnswerRepo | null {
  try {
    const saved = JSON.parse(localStorage.getItem(getStorageKey(userId)) ?? "null") as AnswerRepo | null;
    return saved?.owner && saved.repo && saved.token ? saved : null;
  } catch {
    return null;
  }
}

export function saveAnswerRepo(userId: string, repo: AnswerRepo | null): void {
  if (repo) localStorage.setItem(getStorageKey(userId), JSON.stringify(repo));
  else localStorage.removeItem(getStorageKey(userId));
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
