/** 답변에서 형광펜으로 칠한 곳. 표시를 뺀 글에서의 자리 */
export interface Highlight {
  start: number;
  end: number;
}

// 코드의 ==와 헷갈리지 않게, 안쪽이 글자에 붙어 있을 때만 형광펜으로 읽는다
const MARK_PATTERN = /(^|[^=])==(?![=\s])([^\n]*?[^=\s])==(?!=)/g;

/** "==칠한 말=="을 읽어 표시를 뺀 글과 자리로 나눈다 */
export function parseHighlights(source: string): { text: string; highlights: Highlight[] } {
  const highlights: Highlight[] = [];
  let removed = 0;
  const text = source.replace(MARK_PATTERN, (_, before: string, marked: string, index: number) => {
    const start = index - removed + before.length;
    highlights.push({ start, end: start + marked.length });
    removed += 4;
    return before + marked;
  });
  return { text, highlights };
}

/** 앞뒤 빈칸을 빼고 줄마다 나눈다. 겹치거나 붙은 곳은 하나로 잇고, 표시와 헷갈리는 =가 있으면 칠하지 않는다 */
export function cleanHighlights(text: string, highlights: Highlight[]): Highlight[] {
  const lines = highlights.flatMap(({ start, end }) => {
    let at = start;
    return text
      .slice(start, end)
      .split("\n")
      .map((line) => {
        const from = at + line.length - line.trimStart().length;
        at += line.length + 1;
        return { start: from, end: from + line.trim().length };
      });
  });
  return lines
    .filter(({ start, end }) => end > start)
    .sort((a, b) => a.start - b.start)
    .reduce<Highlight[]>((merged, next) => {
      const last = merged.at(-1);
      if (!last || next.start > last.end) return [...merged, next];
      return [...merged.slice(0, -1), { start: last.start, end: Math.max(last.end, next.end) }];
    }, [])
    .filter(({ start, end }) => {
      const marked = text.slice(start, end);
      return !marked.includes("==") && !marked.startsWith("=") && !marked.endsWith("=") && text[start - 1] !== "=" && text[end] !== "=";
    });
}

/** 저장할 글로 바꾼다 */
export function formatHighlights(text: string, highlights: Highlight[]): string {
  return [...cleanHighlights(text, highlights)].reverse().reduce((result, { start, end }) => `${result.slice(0, start)}==${result.slice(start, end)}==${result.slice(end)}`, text);
}

/** 답변을 고쳐도 칠한 말이 남아 있으면 이어서 칠한다. 지우거나 바꾼 말은 형광펜도 사라진다 */
export function carryHighlights(before: string, highlights: Highlight[], after: string): Highlight[] {
  const shorter = Math.min(before.length, after.length);
  let head = 0;
  while (head < shorter && before[head] === after[head]) head += 1;
  let tail = 0;
  while (tail < shorter - head && before[before.length - 1 - tail] === after[after.length - 1 - tail]) tail += 1;
  const shift = after.length - before.length;

  return highlights.flatMap(({ start, end }) => {
    if (end <= head) return [{ start, end }];
    if (start >= before.length - tail) return [{ start: start + shift, end: end + shift }];
    const marked = before.slice(start, end);
    const found: number[] = [];
    for (let at = after.indexOf(marked); at !== -1; at = after.indexOf(marked, at + 1)) found.push(at);
    if (found.length === 0) return [];
    const nearest = found.reduce((best, at) => (Math.abs(at - start) < Math.abs(best - start) ? at : best));
    return [{ start: nearest, end: nearest + marked.length }];
  });
}
