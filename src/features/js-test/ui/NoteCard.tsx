import { useState } from "react";
import AppButton from "@/shared/ui/atoms/AppButton/AppButton";
import { cn } from "@/shared/lib/cn";
import type { JsItem, JsQuestion, JsResult } from "@/entities/js-test/model/js-test.type";
import { gradeAnswer } from "../model/grade";
import { CodeBox } from "./CodeBox";
import { PlainText } from "./PlainText";
import { QuestionText } from "./QuestionText";

interface NoteCardProps {
  item: JsItem;
  question: JsQuestion;
  /** 진단 때 쓴 답. 맞혔지만 헷갈린 문제면 null */
  myAnswer: string | null;
  isPassed: boolean;
  onPass: () => void;
  onFocus: () => void;
}

/** 약한 문법 하나. 외울 줄을 보고, 가린 뒤 다시 쓴다 */
export function NoteCard({ item, question, myAnswer, isPassed, onPass, onFocus }: NoteCardProps) {
  const [isHidden, setIsHidden] = useState(false);
  const [text, setText] = useState("");
  const [result, setResult] = useState<JsResult | null>(null);

  const check = async () => {
    const graded = await gradeAnswer(question, text);
    setResult(graded);
    if (graded.isCorrect) onPass();
  };

  return (
    <li className="p-5 sm:p-6 bg-surface rounded-lg shadow-card">
      <div className="flex items-start justify-between gap-3">
        <h3 className="text-base font-normal leading-normal text-text">
          <QuestionText text={question.question} />
        </h3>
        {isPassed && <span className="shrink-0 px-2 py-0.5 text-sm font-semibold rounded-sm bg-brand-soft text-brand-ink">외웠어요</span>}
      </div>

      {!isHidden && (
        <div className="mt-3">
          {question.code && <pre className="mb-3 p-3 rounded-md bg-gray-50 text-base font-mono whitespace-pre-wrap break-words text-text">{question.code}</pre>}
          <pre className="p-3 rounded-md bg-brand-soft text-base font-mono font-semibold whitespace-pre-wrap break-words text-brand-ink">{item.key}</pre>
          <p className="mt-2 text-base text-text"><PlainText text={item.tip} /></p>
          <p className="mt-2 text-sm text-textSecondary break-words">
            Python: <code className="font-mono">{item.python}</code>
          </p>
          <p className="mt-1 text-sm text-textSecondary break-words">
            {myAnswer === null ? "맞혔지만 헷갈린 문제예요." : "진단 때 쓴 답: "}
            {myAnswer === null ? null : myAnswer.trim() ? <code className="font-mono whitespace-pre-wrap">{myAnswer}</code> : "비워 둠"}
          </p>
        </div>
      )}
      <div className="flex flex-wrap gap-2 my-3">
        <AppButton variant="outline" color="gray" onClick={() => setIsHidden((prev) => !prev)}>
          {isHidden ? "외울 줄 보기" : "가리고 다시 쓰기"}
        </AppButton>
        <AppButton variant="ghost" color="gray" onClick={onFocus}>
          집중 훈련
        </AppButton>
      </div>

      {isHidden && (
        <>
          <CodeBox question={question} value={text} onChange={setText} onSubmit={check} />
          <div className="flex flex-wrap items-center gap-3 mt-3">
            <AppButton disabled={!text.trim()} onClick={check}>
              확인
            </AppButton>
            {result && (
              <p role="status" className={cn("flex-1 min-w-[12rem] text-base break-words", result.isCorrect ? "font-semibold text-success" : "text-error")}>
                {result.isCorrect ? "맞았어요, 외웠어요!" : <PlainText text={result.message} />}
              </p>
            )}
          </div>
        </>
      )}
    </li>
  );
}
