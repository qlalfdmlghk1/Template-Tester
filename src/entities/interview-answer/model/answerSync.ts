import { AnswerRepoError, readRepoFile, writeRepoFile } from "../api/answerRepo.api";
import type { AnswerRepo } from "../api/answerRepo.api";
import { appendAnswer, parseAnswerFile, replaceAnswer } from "./answerFile";
import { ANSWER_CATEGORIES } from "./interview-answer.type";
import type { AnswerCategory, InterviewAnswer, InterviewAnswerInput } from "./interview-answer.type";

const getPath = (category: AnswerCategory) => `${category}.md`;

const CONTENT_KEYS = ["category", "question", "answer", "note", "isMissed", "isCore"] as const;

export interface AnswerChanges {
  /** 새로 생겼거나 레포에서 바뀐 질문 */
  upserts: { input: InterviewAnswerInput; order: number; isNew: boolean }[];
  removedIds: string[];
}

/** 레포와 견줘 바꿀 것을 고른다. 아직 레포에 보내지 못한 답변은 덮어쓰지 않는다 */
export function getAnswerChanges(answers: InterviewAnswer[], inputs: InterviewAnswerInput[]): AnswerChanges {
  const saved = new Map(answers.map((item) => [item.id, item]));
  const upserts = inputs.flatMap((remote, order) => {
    const current = saved.get(remote.id);
    if (!current) return [{ input: remote, order, isNew: true }];
    const input = current.isUnsynced ? { ...remote, answer: current.answer } : remote;
    return current.order !== order || CONTENT_KEYS.some((key) => current[key] !== input[key]) || Boolean(current.isPerCompany) !== Boolean(input.isPerCompany) || (current.askedBy ?? null) !== (input.askedBy ?? null) ? [{ input, order, isNew: false }] : [];
  });
  const remoteIds = new Set(inputs.map((item) => item.id));
  const missing = answers.filter((item) => !remoteIds.has(item.id) && !item.isUnsynced).map((item) => item.id);
  // 파일 모양이 깨져 질문이 한꺼번에 사라져 보일 때는 연습 기록을 지키려고 지우지 않는다
  return { upserts, removedIds: missing.length * 2 > answers.length ? [] : missing };
}

export async function readAllAnswers(repo: AnswerRepo): Promise<InterviewAnswerInput[]> {
  const files = await Promise.all(ANSWER_CATEGORIES.map(async (category) => parseAnswerFile((await readRepoFile(repo, getPath(category))).text, category)));
  return [...new Map(files.flat().map((item) => [item.id, item])).values()];
}

/** 답변 하나를 레포에 커밋한다. 레포에서 지운 질문이면 다시 더하고, 그사이 파일이 바뀌었으면 새로 읽어 한 번 더 한다 */
export async function pushAnswer(repo: AnswerRepo, item: InterviewAnswerInput, canRetry = true): Promise<void> {
  const path = getPath(item.category);
  const file = await readRepoFile(repo, path);
  const text = replaceAnswer(file.text, item.id, item.answer) ?? appendAnswer(file.text, item);
  if (text === file.text) return;
  try {
    await writeRepoFile(repo, path, { text, sha: file.sha }, `Docs: 답변 고침 - ${item.question}`);
  } catch (error) {
    if (canRetry && error instanceof AnswerRepoError && error.status === 409) return pushAnswer(repo, item, false);
    throw error;
  }
}
