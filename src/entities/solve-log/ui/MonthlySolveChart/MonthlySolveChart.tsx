import { useMemo } from "react";
import { AppChart, ChartCard, getBarOption } from "@/shared/ui/molecules/AppChart";
import type { ChartTheme } from "@/shared/ui/molecules/AppChart";
import { getMonthlySolveCounts } from "../../model/monthlySolves";
import type { SolveLog } from "../../model/solve-log.type";

/** 월별로 푼 코테 문제 수. 이번 달만 진하게 그린다 */
export function MonthlySolveChart({ logs, todayKey }: { logs: SolveLog[]; todayKey: string }) {
  const months = useMemo(() => getMonthlySolveCounts(logs.map((log) => log.dateKey), todayKey), [logs, todayKey]);
  const getOption = useMemo(() => {
    const items = months.map(({ label, count }, index) => ({ name: label, value: count, isStrong: index === months.length - 1 }));
    return (theme: ChartTheme) => getBarOption(theme, items, { unit: "문제" });
  }, [months]);

  return (
    <ChartCard title="월별 푼 문제" description="진한 막대가 이번 달이에요">
      <AppChart label="월별 푼 문제 수" height={180} getOption={getOption} rows={months.map(({ label, count }) => [label, `${count}문제`])} />
    </ChartCard>
  );
}
