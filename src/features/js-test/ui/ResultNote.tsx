import AppIcon from "@/shared/ui/atoms/AppIcon/AppIcon";
import { cn } from "@/shared/lib/cn";
import type { JsResult } from "@/entities/js-test/model/js-test.type";
import { CodeText } from "./CodeText";
import { PlainText } from "./PlainText";

interface ResultNoteProps {
  result: JsResult;
  answer: string;
  tip: string;
}

/** 맞았는지와 정답, 까닭. 틀렸으면 정답이 가장 먼저 눈에 띄게 한다 */
export function ResultNote({ result, answer, tip }: ResultNoteProps) {
  const { isCorrect, message } = result;
  return (
    <div role="status" className="mt-4">
      <p className={cn("flex items-center gap-1.5 text-lg font-bold", isCorrect ? "text-success" : "text-error")}>
        <AppIcon name={isCorrect ? "check" : "x-mark"} size={20} />
        {isCorrect ? "맞았어요" : "틀렸어요"}
      </p>
      <div className={cn("mt-3 p-4 rounded-md", isCorrect ? "bg-gray-50 text-text" : "bg-brand-soft text-brand-ink")}>
        <p className="text-sm font-semibold">{isCorrect ? "모범 답안" : "정답"}</p>
        <pre className={cn("mt-1 font-mono font-semibold whitespace-pre-wrap break-words", isCorrect ? "text-sm sm:text-base" : "text-base sm:text-lg")}>
          <CodeText code={answer} />
        </pre>
      </div>
      {/* 기대한 결과와 내 결과는 줄을 나눠야 견주기 쉽다 */}
      {message && <p className="mt-3 text-base text-text whitespace-pre-line break-words"><PlainText text={message.replace(" / 내 결과 ", "\n내 결과 ")} /></p>}
      <p className="mt-2 text-base text-textSecondary"><PlainText text={tip} /></p>
    </div>
  );
}
