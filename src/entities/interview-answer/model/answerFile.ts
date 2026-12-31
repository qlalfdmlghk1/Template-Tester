import type { AnswerCategory, InterviewAnswerInput } from "./interview-answer.type";

const ID_PATTERN = /^[a-z0-9-]{1,40}$/;

/** 질문 하나의 시작부터 다음 질문 앞까지 */
interface Section {
  start: number;
  end: number;
  text: string;
}

function getSections(file: string): Section[] {
  const starts = [...file.matchAll(/^## /gm)].map((match) => match.index);
  return starts.map((start, index) => {
    const end = starts[index + 1] ?? file.length;
    return { start, end, text: file.slice(start, end) };
  });
}

/** 제목, id 주석, 조심할 점(첫 인용문), 답변으로 나눈다 */
function splitSection(text: string) {
  const match = /^## (.+)\n\s*<!--([^\n]*)-->[^\S\n]*(?:\n|$)/.exec(text);
  if (!match) return null;
  const [id, ...tags] = match[2].split("|").map((part) => part.trim());
  const rest = text.slice(match[0].length);
  const note = /^\s*((?:>[^\n]*(?:\n|$))+)/.exec(rest);
  return {
    id: id.replace(/^id:\s*/, ""),
    tags,
    question: match[1].trim(),
    note: (note?.[1] ?? "").replace(/^> ?/gm, "").trim(),
    answer: rest.slice(note?.[0].length ?? 0).trim(),
    head: text.slice(0, match[0].length + (note?.[0].length ?? 0)).trimEnd(),
  };
}

/** 레포의 분야별 파일을 읽는다. 모양이 맞지 않는 질문은 건너뛴다 */
export function parseAnswerFile(file: string, category: AnswerCategory): InterviewAnswerInput[] {
  return getSections(file.replace(/\r\n/g, "\n")).flatMap(({ text }) => {
    const section = splitSection(text);
    if (!section || !ID_PATTERN.test(section.id)) return [];
    const { id, question, note, answer, tags } = section;
    const isMissed = tags.includes("막힘");
    const askedBy = tags.map((tag) => /^기출\s*(?::\s*(.*))?$/.exec(tag)).find(Boolean);
    return [{ id, category, question, note, answer, isMissed, isCore: isMissed || tags.includes("핵심"), isPerCompany: tags.includes("회사별"), askedBy: askedBy ? (askedBy[1] ?? "") : null }];
  });
}

/** 답변에 적은 제목이 새 질문으로 읽히지 않게 한다 */
function toBody(answer: string): string {
  return answer.trim().replace(/^## /gm, "### ");
}

/** 레포에 없는 질문을 파일 끝에 더한다 */
export function appendAnswer(file: string, { id, question, note, answer, isMissed, isCore, isPerCompany, askedBy }: InterviewAnswerInput): string {
  const tags = [`id: ${id}`, ...(isCore ? ["핵심"] : []), ...(isMissed ? ["막힘"] : []), ...(isPerCompany ? ["회사별"] : []), ...(typeof askedBy === "string" ? [askedBy ? `기출: ${askedBy}` : "기출"] : [])].join(" | ");
  const parts = [file.trimEnd(), `## ${question}`, `<!-- ${tags} -->`, note.replace(/^/gm, "> "), toBody(answer)];
  return `${parts.filter((part, index) => (index === 3 ? note : part)).join("\n\n")}\n`;
}

/** 질문 하나의 답변만 바꾼다. 나머지는 한 글자도 건드리지 않는다. 질문이 없으면 null */
export function replaceAnswer(source: string, id: string, answer: string): string | null {
  const file = source.replace(/\r\n/g, "\n");
  const target = getSections(file).find(({ text }) => splitSection(text)?.id === id);
  const section = target && splitSection(target.text);
  if (!section) return null;
  const body = toBody(answer);
  const isLast = target.end === file.length;
  return `${file.slice(0, target.start)}${section.head}\n${body ? `\n${body}\n` : ""}${isLast ? "" : "\n"}${file.slice(target.end)}`;
}
