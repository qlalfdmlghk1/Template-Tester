import type { ReactNode } from "react";
import { AppTextarea } from "@/shared/ui/atoms/AppTextarea";
import { cn } from "@/shared/lib/cn";
import type { InterviewAnswer } from "@/entities/interview-answer/model/interview-answer.type";
import { parseNote } from "../model/note";
import { formatSeconds, getSpeakingSeconds } from "../model/practice";
import { NoteHead, NoteTail } from "./AnswerNotes";

/** 1분 답변이 길다고 알려줄 초 */
const LONG_SECONDS = 75;

interface AnswerTextProps {
  item: InterviewAnswer;
  /** 고치는 중인 글. null이면 읽기만 한다 */
  draft: string | null;
  onDraftChange: (draft: string) => void;
  /** 내 답변 오른쪽에 둘 버튼 */
  action?: ReactNode;
}

/** 메모와 내 답변, 말하는 데 걸리는 시간 */
export function AnswerText({ item, draft, onDraftChange, action }: AnswerTextProps) {
  const note = parseNote(item.note);
  const text = draft ?? item.answer;
  const seconds = getSpeakingSeconds(text);
  const isLong = seconds > LONG_SECONDS;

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
        {action}
      </div>
      {draft !== null ? (
        <AppTextarea aria-label="내 답변" value={draft} rows={8} autoResize maxRows={20} placeholder="결론 한 문장부터 적어 보세요" onChange={(event) => onDraftChange(event.target.value)} />
      ) : (
        <p className={cn("text-base leading-relaxed whitespace-pre-line", text ? "text-text" : "text-textSecondary")}>{text || "아직 적어 둔 답변이 없어요."}</p>
      )}
      <NoteTail note={note} />
    </>
  );
}
