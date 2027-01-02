import { parseHighlights } from "./highlight";
import type { Highlight } from "./highlight";
import type { InterviewAnswer } from "./interview-answer.type";

/** 회사나 직무에 따라 다르게 말하는 답변. 답변 글 안에 "### 회사 · 직무"로 나눠 적는다 */
export interface AnswerVersion {
  name: string;
  /** 이 버전에서만 조심할 점 */
  note: string;
  text: string;
}

/** 회사와 상관없이 쓰던 답변의 이름 */
export const COMMON_VERSION = "기본";
const NAME_SEPARATOR = " · ";

export const toVersionName = (company: string, job: string) => [company, job].map((part) => part.replace(/\s+/g, " ").trim()).filter(Boolean).join(NAME_SEPARATOR);

const getCompany = (name: string) => name.split(NAME_SEPARATOR)[0];

/** 버전으로 나눈 답변을 읽는다. 나누지 않은 답변이면 빈 목록 */
export function parseVersions(answer: string): AnswerVersion[] {
  if (!answer.startsWith("### ")) return [];
  return answer.split(/^### /m).slice(1).map((part) => {
    const [name, ...lines] = part.split("\n");
    const rest = lines.join("\n");
    const note = /^\s*((?:>[^\n]*(?:\n|$))+)/.exec(rest);
    return { name: name.trim(), note: (note?.[1] ?? "").replace(/^> ?/gm, "").trim(), text: rest.slice(note?.[0].length ?? 0).trim() };
  });
}

function formatVersions(versions: AnswerVersion[]): string {
  return versions.map(({ name, note, text }) => [`### ${name}`, note && note.replace(/^/gm, "> "), text].filter(Boolean).join("\n\n")).join("\n\n");
}

/** 답변에 적은 제목이 새 버전으로 읽히지 않게 한다 */
const toText = (text: string) => text.trim().replace(/^#{2,3} /gm, "#### ");

/** 보고 있는 버전의 글만 바꾼 답변. 나누지 않은 답변이면 통째로 바꾼다 */
export function replaceVersionText(answer: string, name: string | null, text: string): string {
  if (name === null) return text.trim().replace(/^### /, "#### ");
  return formatVersions(parseVersions(answer).map((version) => (version.name === name ? { ...version, text: toText(text) } : version)));
}

/** 새 버전을 맨 위에 더한다. 나누지 않은 답변은 "기본"으로 남긴다 */
export function addVersion(answer: string, name: string, text: string): string {
  const versions = parseVersions(answer);
  const saved = versions.length > 0 ? versions : answer.trim() ? [{ name: COMMON_VERSION, note: "", text: toText(answer) }] : [];
  return formatVersions([{ name, note: "", text: toText(text) }, ...saved]);
}

/** 화면에 보여줄 답변. answer와 note에는 고른 버전의 글이, 형광펜 표시를 뺀 채로 들어 있다 */
export interface AnswerView extends InterviewAnswer {
  /** 저장된 그대로의 답변 */
  source: InterviewAnswer;
  /** 고를 수 있는 버전 이름. 나누지 않았으면 빈 목록 */
  versions: string[];
  version: string | null;
  /** answer에서 형광펜으로 칠한 곳 */
  highlights: Highlight[];
}

/** 직접 고른 버전 → 준비하는 회사 → 기본 → 맨 위 순서로 보여준다 */
export function getAnswerView(source: InterviewAnswer, target: string | null, picked?: string): AnswerView {
  const versions = parseVersions(source.answer);
  const find = (isMatch: (name: string) => boolean) => versions.find(({ name }) => isMatch(name));
  const current =
    find((name) => name === picked) ??
    (target ? (find((name) => name === target) ?? find((name) => getCompany(name) === getCompany(target))) : undefined) ??
    find((name) => name === COMMON_VERSION) ??
    versions[0];
  const { text, highlights } = parseHighlights(current ? current.text : source.answer);
  if (!current) return { ...source, source, answer: text, previousAnswer: parseHighlights(source.previousAnswer).text, versions: [], version: null, highlights };
  const previous = parseHighlights(parseVersions(source.previousAnswer).find(({ name }) => name === current.name)?.text ?? "").text;
  return {
    ...source,
    source,
    answer: text,
    note: [source.note, current.note].filter(Boolean).join("\n"),
    // 다른 버전을 고친 것이면 이 버전의 예전 답변은 지금과 같다
    previousAnswer: previous === text ? "" : previous,
    versions: versions.map(({ name }) => name),
    version: current.name,
    highlights,
  };
}

/** 준비하는 회사로 고를 수 있는 이름. 답변에 적힌 순서대로 겹치지 않게 */
export function getTargets(answers: InterviewAnswer[]): string[] {
  return [...new Set(answers.flatMap((item) => parseVersions(item.answer).map(({ name }) => name)))].filter((name) => name !== COMMON_VERSION);
}
