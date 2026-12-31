export interface AnswerNote {
  /** Claude가 쓴 초안이라 내 말로 고쳐야 하는지 */
  isDraft: boolean;
  keywords: string[];
  /** 키워드가 말하는 순서인지 */
  isFlow: boolean;
  short: { hint: string | null; text: string } | null;
  followUps: { question: string; answer: string }[];
  /** 면접에서 했던 답과 이렇게 고칠 답 */
  past: string | null;
  fix: string | null;
  checks: string[];
  tips: string[];
}

// "60초 → 5초"처럼 수치가 바뀐 것은 순서가 아니라 하나로 본다
const NUMBER_CHANGE = /(\d[^\s→]*)\s*→\s*(?=\d)/g;
const CHANGE_MARK = "⇒";
// 괄호 안의 쉼표에서는 나누지 않는다
const LIST_COMMA = /,\s*(?![^(]*\))/;

const isDefined = (text: string) => text.trim().length > 0;

/** 레포의 메모(> 줄)를 종류별로 나눈다. 모르는 모양은 그대로 조심할 점에 둔다 */
export function parseNote(note: string): AnswerNote {
  const result: AnswerNote = { isDraft: false, keywords: [], isFlow: false, short: null, followUps: [], past: null, fix: null, checks: [], tips: [] };
  note
    .split("\n")
    .map((line) => line.trim())
    .filter(isDefined)
    .forEach((line) => {
      if (/^Claude가 쓴 초안/.test(line)) {
        result.isDraft = true;
        return;
      }
      const keyword = line.match(/^키워드\s*[:=]\s*(.+)$/);
      if (keyword && result.keywords.length === 0) {
        const [first, ...rest] = keyword[1].split(/\.\s+/);
        const flow = first
          .replace(NUMBER_CHANGE, `$1${CHANGE_MARK}`)
          .split(/\s*→\s*/)
          .filter(isDefined)
          .map((text) => text.replaceAll(CHANGE_MARK, " → "));
        result.isFlow = flow.length > 1;
        result.keywords = result.isFlow ? flow : first.split(LIST_COMMA).filter(isDefined);
        if (rest.length > 0) result.tips.push(rest.join(". "));
        return;
      }
      const short = line.match(/^짧은 버전\s*(?:\(([^)]*)\))?\s*:\s*(.+)$/);
      if (short && !result.short) {
        result.short = { hint: short[1] ?? null, text: short[2] };
        return;
      }
      const followUp = line.match(/^(?:예상 )?꼬리질문\s*:?\s*(?:["“](.+?)["”]|([^→]+?))\s*→\s*(.+)$/);
      if (followUp) {
        result.followUps.push({ question: followUp[1] ?? followUp[2], answer: followUp[3] });
        return;
      }
      const labeled = line.match(/^(그때 답|이렇게 고치기|확인할 것)\s*:\s*(.+)$/);
      if (labeled?.[1] === "그때 답" && !result.past) result.past = labeled[2];
      else if (labeled?.[1] === "이렇게 고치기" && !result.fix) result.fix = labeled[2];
      else if (labeled?.[1] === "확인할 것") result.checks.push(labeled[2]);
      else result.tips.push(line);
    });
  return result;
}
