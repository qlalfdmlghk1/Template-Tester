import type { ExamImport, ExamQuestion, ExamTopicScore } from "./exam-note.type";

/** 붙여 넣은 글을 읽지 못한 이유 — 화면에 그대로 보여준다 */
export class ExamImportError extends Error {}

type Raw = Record<string, unknown>;

const MAX_QUESTIONS = 200;

function isRaw(value: unknown): value is Raw {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function toText(value: unknown): string {
  return typeof value === "string" ? value.trim() : typeof value === "number" ? String(value) : "";
}

function toCount(value: unknown): number | null {
  return typeof value === "number" && Number.isFinite(value) && value >= 0 ? Math.round(value) : null;
}

function toTextList(value: unknown): string[] {
  return Array.isArray(value) ? value.map(toText).filter(Boolean) : [];
}

/** 시험지의 <u>밑줄</u>을 앱의 강조 표기로 바꾼다. 다른 태그 모양은 글자로 남는다 (화면에서 HTML로 그리지 않는다) */
function toEmphasis(value: unknown): string {
  return toText(value).replace(/<u>([\s\S]*?)<\/u>/gi, "**$1**");
}

function parseQuestion(raw: unknown): ExamQuestion | null {
  if (!isRaw(raw)) return null;

  const question = toEmphasis(raw.question);
  const answer = toText(raw.answer);
  const choices = toTextList(raw.choices);
  if (!question || !answer) return null;

  const isChoice = raw.type === "choice";
  if (isChoice && !choices.includes(answer)) return null;

  return {
    topic: toText(raw.topic) || "기타",
    type: isChoice ? "choice" : "short",
    question,
    choices: isChoice ? choices : [],
    answer,
    accept: isChoice ? [] : toTextList(raw.accept),
    explanation: toEmphasis(raw.explanation),
    myAnswer: toText(raw.myAnswer),
    reason: raw.reason === "confused" ? "confused" : "wrong",
  };
}

function parseTopic(raw: unknown): ExamTopicScore | null {
  if (!isRaw(raw)) return null;
  const name = toText(raw.name);
  const correct = toCount(raw.correct);
  const total = toCount(raw.total);
  return name && correct !== null && total ? { name, correct, total } : null;
}

/** 이미 만든 시험지가 이 이름으로 결과를 보내므로, 서비스 이름이 바뀌어도 그대로 둔다 */
const EXAM_APP_ID = "upsolve";

/** 시험지의 보내기 버튼가 복사한 글을 해석한다 */
export function parseExamImport(text: string): ExamImport {
  const start = text.indexOf("{");
  const end = text.lastIndexOf("}");

  if (start < 0 || end < start) {
    throw new ExamImportError(
      text.includes("결과]")
        ? "문제 내용이 빠진 결과예요. 시험지에서 ‘보내기’를 눌러 복사해 주세요."
        : "시험 결과를 찾지 못했어요. 시험지에서 ‘보내기’를 눌러 복사해 주세요.",
    );
  }

  let raw: unknown;
  try {
    raw = JSON.parse(text.slice(start, end + 1));
  } catch {
    throw new ExamImportError("복사한 내용이 중간에 잘린 것 같아요. 다시 복사해서 붙여 넣어 주세요.");
  }

  if (!isRaw(raw) || raw.app !== EXAM_APP_ID || !Array.isArray(raw.questions)) {
    throw new ExamImportError("Build-UP에서 읽을 수 있는 시험 결과가 아니에요.");
  }

  const title = toText(raw.title);
  const correct = toCount(raw.correct);
  const total = toCount(raw.total);
  const takenAt = toCount(raw.takenAt);
  if (!title || correct === null || !total || correct > total || !takenAt) {
    throw new ExamImportError("시험 이름이나 점수, 날짜가 빠져 있어요. 다시 복사해 주세요.");
  }

  if (raw.questions.length > MAX_QUESTIONS) {
    throw new ExamImportError(`한 번에 ${MAX_QUESTIONS}문제까지 가져올 수 있어요.`);
  }

  // 일부만 조용히 빠지면 오답이 사라진 줄 모른다 — 하나라도 못 읽으면 멈춘다
  const questions = raw.questions.map((item, index) => {
    const parsed = parseQuestion(item);
    if (!parsed) throw new ExamImportError(`${index + 1}번째 문제를 읽지 못했어요. 문제나 정답이 빠져 있는지 확인해 주세요.`);
    return parsed;
  });

  return {
    title,
    correct,
    total,
    durationSec: toCount(raw.durationSec),
    topics: Array.isArray(raw.topics) ? raw.topics.map(parseTopic).filter((topic) => topic !== null) : [],
    takenAt,
    questions,
  };
}
