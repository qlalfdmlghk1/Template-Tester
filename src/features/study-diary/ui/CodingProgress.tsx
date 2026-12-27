import AppButton from "@/shared/ui/atoms/AppButton/AppButton";
import { addDaysToDateKey, parseDateKey } from "@/shared/lib/date";
import { CODING_END } from "../model/codingPlan";
import type { CodingProblem } from "../model/codingPlan";
import { ProblemList } from "./ProblemList";

interface CodingProgressProps {
  solvedCount: number;
  totalCount: number;
  /** 처음 계획보다 앞선 문제 수. 밀렸으면 음수 */
  lead: number;
  /** 이대로 하면 끝나는 날. 다 봤으면 null */
  finishOn: string | null;
  wrong: CodingProblem[];
  /** 덜 중요한 문제를 빼면 끝나는 날과 그 수 */
  trim: { count: number; finishOn: string | null };
  skippedCount: number;
  onTrim: () => void;
  onRestore: () => void;
}

/** 조금 밀린 것은 따라잡을 수 있어, 이만큼 넘길 때만 문제를 빼자고 권한다 */
const GRACE_DAYS = 7;

const formatDay = (dateKey: string) => {
  const { month, day } = parseDateKey(dateKey);
  return `${month}월 ${day}일`;
};

const getLeadText = (lead: number) => (lead > 0 ? `${lead}문제 앞서 있어요.` : lead < 0 ? `${-lead}문제 밀렸어요.` : "계획대로 가고 있어요.");

/** 코드트리 문제를 얼마나 풀었고, 이 속도면 언제 끝나는지 */
export function CodingProgress({ solvedCount, totalCount, lead, finishOn, wrong, trim, skippedCount, onTrim, onRestore }: CodingProgressProps) {
  const isLate = finishOn !== null && finishOn > addDaysToDateKey(CODING_END, GRACE_DAYS);
  return (
    <section aria-label="코드트리 진행" className="mt-5 pt-5 border-t border-border">
      <p className="text-base font-semibold text-text">
        코드트리에서 혼자 푼 문제 <span className="tabular-nums text-primary">{solvedCount}</span>
        <span className="font-normal tabular-nums text-textSecondary"> / {totalCount}</span>
      </p>
      <div aria-hidden="true" className="h-2 mt-2 overflow-hidden rounded-full bg-gray-100">
        <div className="h-full rounded-full bg-hero" style={{ width: `${(solvedCount / totalCount) * 100}%` }} />
      </div>
      <p className="mt-2 text-sm text-textSecondary">{finishOn ? `${getLeadText(lead)} 이대로 하면 ${formatDay(finishOn)}에 끝나요.` : "계획한 문제를 한 번씩 다 봤어요."}</p>

      {isLate && trim.count > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 mt-4 p-4 rounded-md bg-brand-soft">
          <p className="text-sm text-text">
            {formatDay(CODING_END)}까지 다 풀기 어려워요. 덜 중요한 {trim.count}문제를 빼면 {trim.finishOn ? `${formatDay(trim.finishOn)}에 끝나요.` : "바로 끝나요."}
          </p>
          <AppButton size="sm" onClick={onTrim}>
            {trim.count}문제 빼기
          </AppButton>
        </div>
      )}
      {skippedCount > 0 && (
        <p className="flex items-center gap-1 mt-2 text-sm text-textSecondary">
          덜 중요한 {skippedCount}문제를 뺐어요.
          <AppButton size="sm" variant="ghost" onClick={onRestore}>
            다시 넣기
          </AppButton>
        </p>
      )}

      {wrong.length > 0 && (
        <>
          <p className="mt-4 text-sm font-semibold text-text">아직 혼자 못 푼 문제 {wrong.length}개</p>
          <ProblemList problems={wrong} />
        </>
      )}
    </section>
  );
}
