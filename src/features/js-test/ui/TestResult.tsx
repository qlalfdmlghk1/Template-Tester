import AppButton from "@/shared/ui/atoms/AppButton/AppButton";
import { cn } from "@/shared/lib/cn";
import { parseDateKey } from "@/shared/lib/date";
import { getJsItem } from "@/entities/js-test/model/items";
import { JS_TOPICS } from "@/entities/js-test/model/topics";
import { getCorrectCount, getWeakIds } from "@/entities/js-test/model/jsTest";
import type { JsTest } from "@/entities/js-test/model/js-test.type";

interface TestResultProps {
  state: JsTest;
  onStudy: () => void;
  onRestart: () => void;
}

/** 이보다 낮으면 약한 주제로 본다 */
const WEAK_RATE = 0.7;

/** 진단 점수와 주제별로 맞힌 수, 지난 점수 */
export function TestResult({ state, onStudy, onRestart }: TestResultProps) {
  const { test, history } = state;
  const weakCount = getWeakIds(state).length;
  const topics = JS_TOPICS.map((name, topic) => {
    const ids = test.ids.filter((id) => getJsItem(id)?.topic === topic);
    return { name, total: ids.length, correct: ids.filter((id) => test.results[id]?.isCorrect).length };
  }).filter(({ total }) => total > 0);

  return (
    <section aria-label="진단 결과" className="p-5 sm:p-6 bg-surface rounded-lg shadow-card">
      <h2 className="text-lg font-bold tracking-tight text-text">진단 결과</h2>
      <p className="mt-1 text-base text-textSecondary">
        <span className="text-3xl font-bold text-primary tabular-nums">{getCorrectCount(test)}</span> / {test.ids.length}문제 맞았어요
      </p>

      <ul className="mt-5 list-none">
        {topics.map(({ name, correct, total }) => {
          const isWeak = correct / total < WEAK_RATE;
          return (
            <li key={name} className="grid grid-cols-[6.5rem_1fr_3.5rem] items-center gap-3 py-1.5 text-base text-text">
              <span className={cn(isWeak && "font-semibold text-error")}>{name}</span>
              <span className="h-2.5 rounded-full bg-gray-100 overflow-hidden">
                <span className={cn("block h-full rounded-full", isWeak ? "bg-error" : "bg-primary")} style={{ width: `${(correct / total) * 100}%` }} />
              </span>
              <span className="text-right tabular-nums">
                {correct} / {total}
              </span>
            </li>
          );
        })}
      </ul>

      <div className="flex flex-wrap gap-2 mt-5">
        {weakCount > 0 && <AppButton onClick={onStudy}>약점 {weakCount}개 외우기</AppButton>}
        <AppButton variant="outline" color="gray" onClick={onRestart}>
          다른 문제로 다시 진단
        </AppButton>
      </div>

      <h3 className="mt-7 mb-1 text-base font-bold text-text">지난 점수</h3>
      <ul className="list-none divide-y divide-border">
        {[...history].reverse().map(({ dateKey, kind, correct, total }, index) => {
          const { month, day } = parseDateKey(dateKey);
          return (
            <li key={`${dateKey}-${index}`} className="flex justify-between gap-3 py-2.5 text-base text-text">
              <span>
                {month}월 {day}일 {kind === "test" ? "진단" : "재시험"}
              </span>
              <span className="tabular-nums">
                {correct} / {total}
              </span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
