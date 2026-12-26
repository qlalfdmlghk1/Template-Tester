import AppIcon from "@/shared/ui/atoms/AppIcon/AppIcon";
import { AppTextarea } from "@/shared/ui/atoms/AppTextarea";
import { cn } from "@/shared/lib/cn";
import type { InterviewAnswer } from "@/entities/interview-answer/model/interview-answer.type";
import { formatSeconds, getSpeakingSeconds } from "../model/practice";

/** 1분 답변이 길다고 알려줄 초 */
const LONG_SECONDS = 75;

interface AnswerTextProps {
  item: InterviewAnswer;
  /** 고치는 중인 글. null이면 읽기만 한다 */
  draft: string | null;
  onDraftChange: (draft: string) => void;
  /** 자리가 넓으면 조심할 점을 답변 오른쪽에 둔다 */
  isWide?: boolean;
}

/** 조심할 점과 내 답변, 말하는 데 걸리는 시간 */
export function AnswerText({ item, draft, onDraftChange, isWide = false }: AnswerTextProps) {
  const text = draft ?? item.answer;
  const seconds = getSpeakingSeconds(text);
  const isLong = seconds > LONG_SECONDS;

  const hasSideNote = isWide && Boolean(item.note);

  return (
    <div className={cn(hasSideNote && "lg:grid lg:grid-cols-[minmax(0,1fr)_300px] lg:items-start lg:gap-8")}>
      {item.note && (
        <div className={cn("flex gap-2.5 mb-5 px-4 py-3 rounded-md bg-yellow-50", hasSideNote && "lg:order-last lg:mb-0")}>
          <AppIcon name="light-bulb" size={18} className="shrink-0 mt-px text-yellow-800" />
          <div className="min-w-0 text-sm leading-relaxed">
            <p className="font-semibold text-yellow-800">조심할 점</p>
            <p className="whitespace-pre-line text-text">{item.note}</p>
          </div>
        </div>
      )}
      <div className="min-w-0">
        <p className="flex flex-wrap items-baseline justify-between gap-x-3 mb-2 text-sm">
          <span className="font-semibold text-text">내 답변</span>
          {seconds > 0 && (
            <span className={cn("tabular-nums", isLong ? "font-semibold text-primary" : "text-textSecondary")}>
              말하면 약 {formatSeconds(seconds)}
              {isLong && ", 조금 길어요"}
            </span>
          )}
        </p>
        {draft !== null ? (
          <AppTextarea aria-label="내 답변" value={draft} rows={8} autoResize maxRows={20} placeholder="결론 한 문장부터 적어 보세요" onChange={(event) => onDraftChange(event.target.value)} />
        ) : (
          <p className={cn("text-base leading-relaxed whitespace-pre-line", text ? "text-text" : "text-textSecondary")}>{text || "아직 적어 둔 답변이 없어요."}</p>
        )}
      </div>
    </div>
  );
}
