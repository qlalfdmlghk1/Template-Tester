import { useRef, useState } from "react";
import type { ReactNode } from "react";
import AppButton from "@/shared/ui/atoms/AppButton/AppButton";
import { AppTextarea } from "@/shared/ui/atoms/AppTextarea";
import { cn } from "@/shared/lib/cn";
import type { AnswerView } from "@/entities/interview-answer/model/answerVersion";
import { cleanHighlights } from "@/entities/interview-answer/model/highlight";
import type { Highlight } from "@/entities/interview-answer/model/highlight";
import { parseNote } from "../model/note";
import { formatSeconds, getSpeakingSeconds } from "../model/practice";
import { HighlightText } from "./HighlightText";
import { Highlighter } from "./Highlighter";
import { NoteHead, NoteTail } from "./AnswerNotes";

/** 1분 답변이 길다고 알려줄 초 */
const LONG_SECONDS = 75;

interface AnswerTextProps {
  item: AnswerView;
  /** 고치는 중인 글. null이면 읽기만 한다 */
  draft: string | null;
  onDraftChange: (draft: string) => void;
  onHighlight: (item: AnswerView, highlights: Highlight[]) => Promise<void>;
  /** 내 답변 오른쪽에 둘 버튼 */
  action?: ReactNode;
}

/** 메모와 내 답변, 말하는 데 걸리는 시간 */
export function AnswerText({ item, draft, onDraftChange, onHighlight, action }: AnswerTextProps) {
  const note = parseNote(item.note);
  const text = draft ?? item.answer;
  const seconds = getSpeakingSeconds(text);
  const isLong = seconds > LONG_SECONDS;
  const [isKeywordsOnly, setIsKeywordsOnly] = useState(false);
  /** 저장이 끝나기 전에도 칠한 것이 바로 보이게 한다 */
  const [pending, setPending] = useState<Highlight[] | null>(null);
  const lastSave = useRef(0);
  const highlights = pending ?? item.highlights;
  const hidesRest = isKeywordsOnly && highlights.length > 0;

  const changeHighlights = async (next: Highlight[]) => {
    const save = ++lastSave.current;
    const cleaned = cleanHighlights(item.answer, next);
    setPending(cleaned);
    try {
      await onHighlight(item, cleaned);
    } catch {
      // 실패 안내는 화면이 띄우고, 저장된 모습으로 돌아간다
    }
    if (save === lastSave.current) setPending(null);
  };

  return (
    <>
      <NoteHead note={note} />
      <div className="flex items-center justify-between gap-3 min-h-[32px] mb-1.5">
        <p className="flex flex-wrap items-baseline gap-x-2 text-sm">
          <span className="font-semibold text-text">내 답변</span>
          {seconds > 0 && (
            <span className={cn("tabular-nums", isLong ? "font-semibold text-primary" : "text-textSecondary")}>
              말하면 약 {formatSeconds(seconds)}
              {isLong && ", 조금 길어요"}
            </span>
          )}
        </p>
        <div className="flex items-center shrink-0 gap-1">
          {draft === null && highlights.length > 0 && (
            <AppButton size="sm" variant="ghost" color="gray" aria-pressed={hidesRest} onClick={() => setIsKeywordsOnly((prev) => !prev)}>
              {hidesRest ? "전체 보기" : "키워드만 보기"}
            </AppButton>
          )}
          {action}
        </div>
      </div>
      {draft !== null ? (
        <AppTextarea aria-label="내 답변" value={draft} rows={8} autoResize maxRows={20} placeholder="결론 한 문장부터 적어 보세요" onChange={(event) => onDraftChange(event.target.value)} />
      ) : text ? (
        <>
          <Highlighter key={item.version} highlights={highlights} isDisabled={hidesRest} onChange={changeHighlights}>
            <HighlightText text={text} highlights={highlights} hidesRest={hidesRest} />
          </Highlighter>
          {highlights.length === 0 && <p className="mt-2 text-sm text-textSecondary">꼭 말할 단어나 숫자를 골라 형광펜으로 칠해 보세요. 3~5군데면 충분해요.</p>}
        </>
      ) : (
        <p className="text-base leading-relaxed text-textSecondary">아직 적어 둔 답변이 없어요.</p>
      )}
      <NoteTail note={note} />
    </>
  );
}
