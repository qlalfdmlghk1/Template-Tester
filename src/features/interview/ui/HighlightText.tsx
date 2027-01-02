import type { Highlight } from "@/entities/interview-answer/model/highlight";
import { cn } from "@/shared/lib/cn";

interface HighlightTextProps {
  text: string;
  highlights: Highlight[];
  /** 칠한 말만 남기고 나머지는 흐리게 가린다 */
  hidesRest?: boolean;
}

/** 형광펜을 칠한 답변. 글자를 더하지 않아서 화면에서 고른 자리와 글의 자리가 같다 */
export function HighlightText({ text, highlights, hidesRest = false }: HighlightTextProps) {
  const plain = (start: number, end?: number) => (
    <span key={`plain-${start}`} aria-hidden={hidesRest || undefined} className={cn(hidesRest && "blur-[6px] opacity-50 select-none")}>
      {text.slice(start, end)}
    </span>
  );
  return (
    <>
      {highlights.map(({ start, end }, index) => [
        plain(highlights[index - 1]?.end ?? 0, start),
        <mark key={start} data-highlight={index} className="rounded-sm bg-hero-soft font-semibold text-hero-ink box-decoration-clone">
          {text.slice(start, end)}
        </mark>,
      ])}
      {plain(highlights.at(-1)?.end ?? 0)}
    </>
  );
}
