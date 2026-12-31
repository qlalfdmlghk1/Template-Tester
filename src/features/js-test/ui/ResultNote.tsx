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

/** 맞았는지와 까닭, 모범 답안 */
export function ResultNote({ result, answer, tip }: ResultNoteProps) {
  const { isCorrect, message } = result;
  return (
    <div role="status" className="mt-4">
      <p className={cn("flex items-center gap-1.5 text-lg font-bold", isCorrect ? "text-success" : "text-error")}>
        <AppIcon name={isCorrect ? "check" : "x-mark"} size={20} />
        {isCorrect ? "맞았어요" : "틀렸어요"}
      </p>
      {message && <p className="mt-1 text-base text-text break-words"><PlainText text={message} /></p>}
      <p className="mt-3 text-sm font-semibold text-textSecondary">모범 답안</p>
      <pre className="mt-1 text-sm sm:text-base font-mono font-semibold whitespace-pre-wrap break-words text-text"><CodeText code={answer} /></pre>
      <p className="mt-2 text-base text-textSecondary"><PlainText text={tip} /></p>
    </div>
  );
}
