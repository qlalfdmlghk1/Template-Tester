import { useId, useState } from "react";
import AppButton from "@/shared/ui/atoms/AppButton/AppButton";
import { ActionBar } from "@/shared/ui/molecules/ActionBar";
import { cn } from "@/shared/lib/cn";
import { JS_TOPICS } from "@/entities/js-test/model/topics";
import { FOCUS_STREAK } from "@/entities/js-test/model/jsTest";
import { getJsQuestion } from "@/entities/js-test/model/questions";
import type { JsFocus, JsFocusPhase, JsItem, JsResult } from "@/entities/js-test/model/js-test.type";
import { gradeAnswer, isSameCode } from "../model/grade";
import { CodeBox } from "./CodeBox";
import { CodeText } from "./CodeText";
import { TipNote } from "./TipNote";
import { QuestionText } from "./QuestionText";
import { ResultNote } from "./ResultNote";

interface FocusRunnerProps {
  item: JsItem;
  focus: JsFocus;
  onAnswer: (isCorrect: boolean) => void;
  onStop: () => void;
}

const PHASES: { value: JsFocusPhase; label: string }[] = [
  { value: "copy", label: "따라 쓰기" },
  { value: "recall", label: "안 보고 쓰기" },
  { value: "solve", label: "이어서 맞히기" },
];

function KeyNote({ item }: { item: JsItem }) {
  return (
    <>
      <pre className="p-3 rounded-md bg-brand-soft text-base font-mono font-semibold whitespace-pre-wrap break-words text-brand-ink"><CodeText code={item.key} /></pre>
      <TipNote item={item} className="mt-2" />
    </>
  );
}

/** 외울 줄을 보고 그대로 쓴다. 실행하지 않고 글자만 견준다 */
function CopyStep({ item, onDone }: { item: JsItem; onDone: () => void }) {
  const id = useId();
  const [text, setText] = useState("");
  const [isWrong, setIsWrong] = useState(false);

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        if (isSameCode(text, item.key)) onDone();
        else setIsWrong(true);
      }}
    >
      <KeyNote item={item} />
      <label htmlFor={id} className="block mt-4 text-base font-semibold text-text">
        위 코드를 보고 그대로 쓰세요
      </label>
      <textarea
        id={id}
        value={text}
        rows={item.key.split("\n").length}
        spellCheck={false}
        autoCapitalize="off"
        autoComplete="off"
        autoCorrect="off"
        onChange={(event) => {
          setText(event.target.value);
          setIsWrong(false);
        }}
        className="block w-full mt-2 px-3 py-2.5 text-base leading-normal font-mono rounded-sm border border-gray-400 bg-surface text-text resize-y [field-sizing:content] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
      />
      <p className="mt-1.5 text-sm text-textSecondary">띄어쓰기와 // 뒤의 설명은 달라도 돼요.</p>
      {isWrong && (
        <p role="alert" className="mt-2 text-base text-error">
          다른 글자가 있어요. 괄호와 따옴표를 한 번 더 보세요.
        </p>
      )}
      <ActionBar className="mt-4">
        <AppButton type="submit" size="lg" disabled={!text.trim()}>
          확인
        </AppButton>
      </ActionBar>
    </form>
  );
}

/** 문제 하나를 풀고 채점한 뒤 다음으로 간다. 틀리면 외울 줄을 다시 보여준다 */
function SolveStep({ item, focus, onDone }: { item: JsItem; focus: JsFocus; onDone: (isCorrect: boolean) => void }) {
  const isRecall = focus.phase === "recall";
  const question = getJsQuestion(item.id, isRecall ? "a" : focus.variant);
  const [text, setText] = useState("");
  const [result, setResult] = useState<JsResult | null>(null);
  const [isGrading, setIsGrading] = useState(false);

  const submit = async (answer: string) => {
    if (isGrading || result) return;
    setIsGrading(true);
    setResult(await gradeAnswer(question, answer));
    setIsGrading(false);
  };
  const next = () => {
    onDone(Boolean(result?.isCorrect));
    setText("");
    setResult(null);
  };
  const isPassing = result?.isCorrect && !isRecall && focus.streak + 1 >= FOCUS_STREAK;
  const hasNext = (focus.queue?.indexOf(item.id) ?? 0) + 1 < (focus.queue?.length ?? 0);

  return (
    <>
      <h3 className="mb-4 text-lg font-normal leading-normal text-text">
        <QuestionText text={question.question} />
      </h3>
      <CodeBox question={question} value={text} readOnly={Boolean(result)} onChange={setText} onSubmit={() => submit(text)} />
      {result && <ResultNote result={result} answer={question.answer} tip={item.tip} />}
      {result && !result.isCorrect && (
        <div className="mt-4">
          <p className="mb-1 text-sm font-semibold text-textSecondary">외울 줄</p>
          <pre className="p-3 rounded-md bg-brand-soft text-base font-mono font-semibold whitespace-pre-wrap break-words text-brand-ink"><CodeText code={item.key} /></pre>
        </div>
      )}
      <ActionBar className="mt-5">
        {result ? (
          <AppButton key="next" size="lg" autoFocus onClick={next}>
            {isPassing ? (hasNext ? "다음 문법" : "훈련 완료") : !result.isCorrect && isRecall ? "다시 쓰기" : "다음"}
          </AppButton>
        ) : (
          <>
            <AppButton key="skip" size="lg" variant="outline" color="gray" disabled={isGrading} onClick={() => submit("")}>
              모르겠어요
            </AppButton>
            <AppButton key="submit" size="lg" disabled={!text.trim()} loading={isGrading} onClick={() => submit(text)}>
              제출
            </AppButton>
          </>
        )}
      </ActionBar>
    </>
  );
}

/** 자꾸 틀리는 문법 하나를 손에 익을 때까지 쓴다 */
export function FocusRunner({ item, focus, onAnswer, onStop }: FocusRunnerProps) {
  const current = PHASES.findIndex(({ value }) => value === focus.phase);
  const queue = focus.queue ?? [];
  const order = queue.indexOf(item.id);
  return (
    <section aria-label="집중 훈련" className="p-5 sm:p-6 bg-surface rounded-lg shadow-card">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-lg font-bold tracking-tight text-text">집중 훈련: {JS_TOPICS[item.topic]}</h2>
        <AppButton size="sm" variant="ghost" color="gray" onClick={onStop}>
          그만하기
        </AppButton>
      </div>
      {queue.length > 1 && (
        <div className="flex items-center gap-3 mt-2">
          <div aria-hidden="true" className="flex flex-1 gap-1">
            {queue.map((id, index) => (
              <span key={id} className={cn("flex-1 h-2 rounded-full", index < order ? "bg-hero" : index === order ? "bg-primary" : "bg-gray-100")} />
            ))}
          </div>
          <p className="shrink-0 text-base text-textSecondary tabular-nums">
            문법 <span className="font-bold text-primary">{order + 1}</span> / {queue.length}
          </p>
        </div>
      )}
      <ol className="flex flex-wrap gap-x-4 gap-y-1 mt-3 mb-5 list-none">
        {PHASES.map(({ value, label }, index) => (
          <li key={value} aria-current={index === current ? "step" : undefined} className={cn("text-base", index === current ? "font-bold text-primary" : "text-textSecondary")}>
            {index + 1}. {label}
          </li>
        ))}
      </ol>
      {focus.phase === "solve" && (
        <p className="mb-4 text-base text-text">
          이어서 맞힌 문제 <span className="font-bold text-primary tabular-nums">{focus.streak}</span> / {FOCUS_STREAK}
        </p>
      )}
      {focus.phase === "copy" ? (
        <CopyStep item={item} onDone={() => onAnswer(true)} />
      ) : (
        <SolveStep key={`${focus.phase}-${focus.variant}`} item={item} focus={focus} onDone={onAnswer} />
      )}
    </section>
  );
}
