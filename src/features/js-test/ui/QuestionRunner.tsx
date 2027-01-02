import { useState } from "react";
import AppButton from "@/shared/ui/atoms/AppButton/AppButton";
import { ActionBar } from "@/shared/ui/molecules/ActionBar";
import AppSwitch from "@/shared/ui/atoms/AppSwitch/AppSwitch";
import { cn } from "@/shared/lib/cn";
import { getJsItem } from "@/entities/js-test/model/items";
import { JS_TOPICS } from "@/entities/js-test/model/topics";
import { getJsQuestion } from "@/entities/js-test/model/questions";
import { getAnsweredCount, getVariant } from "@/entities/js-test/model/jsTest";
import type { JsResult, JsRun } from "@/entities/js-test/model/js-test.type";
import { gradeAnswer } from "../model/grade";
import { CodeBox } from "./CodeBox";
import { QuestionText } from "./QuestionText";
import { ResultNote } from "./ResultNote";

interface QuestionRunnerProps {
  title: string;
  run: JsRun;
  /** 헷갈린다고 표시한 문제. 표시하지 않는 시험이면 넘기지 않는다 */
  flags?: string[];
  onToggleFlag?: (id: string) => void;
  onSubmit: (id: string, answer: string, result: JsResult) => void;
  onFinish: () => void;
}

/** 한 문제씩 풀고 바로 채점한다. 나갔다 와도 안 푼 문제부터 이어진다 */
export function QuestionRunner({ title, run, flags = [], onToggleFlag, onSubmit, onFinish }: QuestionRunnerProps) {
  const ids = run.ids.filter((id) => getJsItem(id));
  const findNext = (from: number) => [...ids.slice(from), ...ids.slice(0, from)].find((id) => !run.results[id]);
  const [currentId, setCurrentId] = useState(() => findNext(0) ?? ids[ids.length - 1]);
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [isGrading, setIsGrading] = useState(false);

  const index = ids.indexOf(currentId);
  const item = getJsItem(currentId);
  if (!item) return null;
  const question = getJsQuestion(currentId, getVariant(run, currentId));
  const result = run.results[currentId];
  const answer = result ? (run.answers[currentId] ?? "") : (drafts[currentId] ?? "");
  const nextId = findNext(index + 1);
  const answered = getAnsweredCount(run);

  const submit = async (text: string) => {
    if (isGrading || result) return;
    setIsGrading(true);
    const graded = await gradeAnswer(question, text);
    onSubmit(currentId, text, graded);
    setIsGrading(false);
  };

  return (
    <section aria-label={title} className="p-5 sm:p-6 bg-surface rounded-lg shadow-card">
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="text-lg font-bold tracking-tight text-text">{title}</h2>
        <p className="text-base text-textSecondary tabular-nums whitespace-nowrap">
          <span className="font-bold text-primary">{answered}</span> / {ids.length}
        </p>
      </div>
      <div role="progressbar" aria-label="푼 문제" aria-valuenow={answered} aria-valuemax={ids.length} className="h-2 mt-2 rounded-full bg-gray-100 overflow-hidden">
        <div className="h-full rounded-full bg-primary" style={{ width: `${(answered / ids.length) * 100}%` }} />
      </div>

      <p className="mt-6 text-sm font-semibold text-textSecondary">
        {index + 1}번, {JS_TOPICS[item.topic]}
      </p>
      <h3 className="mt-1 mb-4 text-lg font-normal leading-normal text-text">
        <QuestionText text={question.question} />
      </h3>
      <CodeBox
        key={currentId}
        question={question}
        value={answer}
        readOnly={Boolean(result)}
        onChange={(value) => setDrafts((prev) => ({ ...prev, [currentId]: value }))}
        onSubmit={() => submit(answer)}
      />

      {result && <ResultNote result={result} answer={question.answer} tip={item.tip} />}

      {onToggleFlag && (
        <div className="flex justify-center mt-5">
          <AppSwitch checked={flags.includes(currentId)} onChange={() => onToggleFlag(currentId)} label="헷갈렸어요" />
        </div>
      )}
      <ActionBar className="mt-5">
        {result ? (
          // 낸 뒤에 Enter를 한 번 더 누르면 다음 문제로 간다
          <AppButton key="next" size="lg" autoFocus onClick={() => (nextId ? setCurrentId(nextId) : onFinish())}>
            {nextId ? "다음 문제" : "결과 보기"}
          </AppButton>
        ) : (
          <>
            <AppButton key="skip" size="lg" variant="outline" color="gray" disabled={isGrading} onClick={() => submit("")}>
              모르겠어요
            </AppButton>
            <AppButton key="submit" size="lg" disabled={!answer.trim()} loading={isGrading} onClick={() => submit(answer)}>
              제출
            </AppButton>
          </>
        )}
      </ActionBar>

      {ids.length > 5 && (
        <details className="mt-5 pt-4 border-t border-border">
          <summary className="min-h-[40px] py-2 text-base font-semibold text-textSecondary cursor-pointer">다른 문제로 가기</summary>
          <ul className="grid grid-cols-[repeat(auto-fill,minmax(44px,1fr))] gap-1.5 mt-2 list-none">
            {ids.map((id, order) => {
              const state = run.results[id];
              return (
                <li key={id}>
                  <button
                    type="button"
                    aria-current={id === currentId}
                    aria-label={`${order + 1}번${state ? (state.isCorrect ? ", 맞음" : ", 틀림") : ""}`}
                    onClick={() => setCurrentId(id)}
                    className={cn(
                      "w-full h-11 rounded-sm text-base tabular-nums border border-transparent",
                      !state && "bg-gray-50 text-textSecondary",
                      state?.isCorrect && "bg-brand-soft text-brand-ink font-semibold",
                      state && !state.isCorrect && "bg-surface border-error text-error font-semibold",
                      id === currentId && "ring-2 ring-primary",
                    )}
                  >
                    {order + 1}
                  </button>
                </li>
              );
            })}
          </ul>
        </details>
      )}
    </section>
  );
}
