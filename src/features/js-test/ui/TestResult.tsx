import AppButton from "@/shared/ui/atoms/AppButton/AppButton";
import { ActionBar } from "@/shared/ui/molecules/ActionBar";
import { parseDateKey } from "@/shared/lib/date";
import { getCorrectCount, getWeakIds } from "@/entities/js-test/model/jsTest";
import type { JsTest } from "@/entities/js-test/model/js-test.type";
import { TopicSkill } from "./TopicSkill";

interface TestResultProps {
  state: JsTest;
  today: string;
  /** 진단을 마친 뒤에 더해져 아직 안 푼 문제 수 */
  unsolvedCount: number;
  onSolveAdded: () => void;
  onOpenNote: (topic: number) => void;
  /** 고른 유형의 문법만 이어서 집중 훈련한다 */
  onFocusTopic: (ids: string[]) => void;
  onReview: (ids: string[]) => void;
  onStudy: () => void;
  onRestart: () => void;
}

/** 진단 점수와 유형별 성취도, 지난 점수 */
export function TestResult({ state, today, unsolvedCount, onSolveAdded, onOpenNote, onFocusTopic, onReview, onStudy, onRestart }: TestResultProps) {
  const { test, history } = state;
  const weakCount = getWeakIds(state).length;

  return (
    <section aria-label="진단평가 결과" className="p-5 sm:p-6 bg-surface rounded-lg shadow-card">
      <h2 className="text-lg font-bold tracking-tight text-text">진단평가 결과</h2>
      <p className="mt-1 text-base text-textSecondary">
        <span className="text-3xl font-bold text-primary tabular-nums">{getCorrectCount(test)}</span> / {test.ids.length}문제 맞았어요
      </p>

      {unsolvedCount > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 mt-4 p-4 rounded-md bg-brand-soft">
          <p className="text-base font-semibold text-brand-ink">안 푼 문제가 {unsolvedCount}개 있어요</p>
          <AppButton onClick={onSolveAdded}>안 푼 문제만 풀기</AppButton>
        </div>
      )}

      <div className="mt-7">
        <TopicSkill state={state} onOpenNote={onOpenNote} onFocusTopic={onFocusTopic} today={today} onReview={onReview} />
      </div>

      <ActionBar className="mt-5">
        <AppButton size="lg" variant="outline" color="gray" onClick={onRestart}>
          다른 문제로 다시 응시
        </AppButton>
        {weakCount > 0 && (
          <AppButton size="lg" onClick={onStudy}>
            약점 {weakCount}개 외우기
          </AppButton>
        )}
      </ActionBar>

      <h3 className="mt-7 mb-1 text-base font-bold text-text">성적 기록</h3>
      <ul className="list-none divide-y divide-border">
        {[...history].reverse().map(({ dateKey, kind, correct, total }, index) => {
          const { month, day } = parseDateKey(dateKey);
          return (
            <li key={`${dateKey}-${index}`} className="flex justify-between gap-3 py-2.5 text-base text-text">
              <span>
                {month}월 {day}일 {kind === "test" ? "진단평가" : "재시험"}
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
