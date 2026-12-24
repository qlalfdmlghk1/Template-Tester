import { addDaysToDateKey, parseDateKey } from "@/shared/lib/date";

export interface MonthlySolve {
  /** YYYY-MM */
  month: string;
  /** "12월" */
  label: string;
  count: number;
}

/** 이번 달까지 최근 몇 달 동안 푼 문제 수. 안 푼 달도 0으로 넣는다 */
export function getMonthlySolveCounts(dateKeys: string[], todayKey: string, months = 6): MonthlySolve[] {
  const result: MonthlySolve[] = [];
  let firstDay = `${todayKey.slice(0, 7)}-01`;

  for (let index = 0; index < months; index++) {
    const month = firstDay.slice(0, 7);
    result.unshift({ month, label: `${parseDateKey(firstDay).month}월`, count: dateKeys.filter((key) => key.startsWith(month)).length });
    firstDay = `${addDaysToDateKey(firstDay, -1).slice(0, 7)}-01`;
  }
  return result;
}
