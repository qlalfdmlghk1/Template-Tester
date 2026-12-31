import { useState } from "react";
import AppButton from "@/shared/ui/atoms/AppButton/AppButton";
import AppIcon from "@/shared/ui/atoms/AppIcon/AppIcon";
import type { JsItem, JsQuestion, JsResult } from "@/entities/js-test/model/js-test.type";
import { gradeAnswer } from "../model/grade";
import { CodeBox } from "./CodeBox";
import { CodeText } from "./CodeText";
import { PlainText } from "./PlainText";
import { TipNote } from "./TipNote";
import { QuestionText } from "./QuestionText";

interface NoteCardProps {
  item: JsItem;
  question: JsQuestion;
  /** 진단 때 쓴 답. 맞혔지만 헷갈린 문제면 null */
  myAnswer: string | null;
  isPassed: boolean;
  /** 맞힌 뒤 누를 버튼 */
  nextLabel: string;
  onPass: () => void;
  onNext: () => void;
  onFocus: () => void;
}

function Compare({ label, code }: { label: string; code: string }) {
  return (
    <div className="min-w-0 p-3 rounded-md bg-gray-50">
      <dt className="text-sm text-textSecondary">{label}</dt>
      <dd className="mt-1 text-sm font-mono whitespace-pre-wrap break-words text-text"><CodeText code={code} /></dd>
    </div>
  );
}

/** 약한 문법 하나. 외울 줄을 보고, 가린 뒤 다시 쓴다 */
export function NoteCard({ item, question, myAnswer, isPassed, nextLabel, onPass, onNext, onFocus }: NoteCardProps) {
  const [isHidden, setIsHidden] = useState(false);
  const [text, setText] = useState("");
  const [result, setResult] = useState<JsResult | null>(null);
  const [isGrading, setIsGrading] = useState(false);

  const check = async () => {
    if (isGrading || result?.isCorrect) return;
    setIsGrading(true);
    const graded = await gradeAnswer(question, text);
    setIsGrading(false);
    setResult(graded);
    if (graded.isCorrect) onPass();
  };
  const toggle = () => {
    setIsHidden((prev) => !prev);
    setResult(null);
  };

  return (
    <div>
      <h3 className="text-xl font-normal leading-normal text-center text-text">
        <QuestionText text={question.question} />
      </h3>

      {!isHidden && (
        <>
          {question.code && <pre className="mt-5 p-4 rounded-md bg-gray-50 text-base font-mono whitespace-pre-wrap break-words text-text">{question.code}</pre>}
          <pre className="flex justify-center mt-5 px-4 py-6 rounded-md bg-brand-soft text-base sm:text-lg font-mono font-semibold text-brand-ink">
            <code className="min-w-0 whitespace-pre-wrap break-words"><CodeText code={item.key} />
            </code>
          </pre>
          <TipNote item={item} className="mt-4 text-center" />
          <dl className="grid sm:grid-cols-2 gap-2 sm:gap-3 mt-5">
            <Compare label="Python으로는" code={item.python} />
            <Compare label="진단 때 내 답" code={myAnswer === null ? "맞혔지만 헷갈린 문제예요" : myAnswer.trim() || "비워 뒀어요"} />
          </dl>
        </>
      )}

      {isHidden && (
        <div className="mt-5">
          <CodeBox question={question} value={text} autoFocus readOnly={result?.isCorrect} onChange={setText} onSubmit={check} />
          {result && (
            <p role="status" className={result.isCorrect ? "flex items-center justify-center gap-1.5 mt-4 text-lg font-bold text-success" : "mt-4 text-base text-center break-words text-error"}>
              {result.isCorrect ? (
                <>
                  <AppIcon name="check" size={20} />
                  맞았어요, 외웠어요!
                </>
              ) : (
                <PlainText text={result.message} />
              )}
            </p>
          )}
        </div>
      )}

      <div className="flex flex-col-reverse sm:flex-row justify-center gap-2 mt-6">
        {!isHidden && (
          <>
            <AppButton size="lg" variant="ghost" color="gray" onClick={isPassed ? onNext : onFocus}>
              {isPassed ? nextLabel : "집중 훈련"}
            </AppButton>
            <AppButton size="lg" className="sm:min-w-[200px]" onClick={toggle}>
              {isPassed ? "한 번 더 써 보기" : "가리고 써 보기"}
            </AppButton>
          </>
        )}
        {isHidden && !result?.isCorrect && (
          <>
            <AppButton size="lg" variant="ghost" color="gray" onClick={toggle}>
              외울 줄 보기
            </AppButton>
            <AppButton size="lg" className="sm:min-w-[200px]" disabled={!text.trim()} loading={isGrading} onClick={check}>
              확인
            </AppButton>
          </>
        )}
        {isHidden && result?.isCorrect && (
          // 맞힌 뒤 Enter를 한 번 더 누르면 다음 것으로 간다
          <AppButton size="lg" className="sm:min-w-[200px]" autoFocus onClick={onNext}>
            {nextLabel}
          </AppButton>
        )}
      </div>
    </div>
  );
}
