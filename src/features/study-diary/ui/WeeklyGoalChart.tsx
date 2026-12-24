import { useMemo } from "react";
import { AppChart, ChartCard, getBarOption } from "@/shared/ui/molecules/AppChart";
import type { ChartTheme } from "@/shared/ui/molecules/AppChart";
import type { WeeklyResult } from "../model/record";

/** 주별로 평일에 채운 날. 목표를 채운 주만 진하게 그린다 */
export function WeeklyGoalChart({ results }: { results: WeeklyResult[] }) {
  const getOption = useMemo(() => {
    const items = results.map(({ label, filled, isReached }) => ({ name: label, value: filled, isStrong: isReached }));
    return (theme: ChartTheme) => getBarOption(theme, items, { unit: "일", max: 5 });
  }, [results]);

  return (
    <ChartCard title="주별 공부한 평일" description="진한 막대는 목표를 채운 주예요">
      <AppChart
        label="주별로 공부한 평일 수"
        height={180}
        getOption={getOption}
        rows={results.map(({ label, filled, goal, isReached }) => [`${label} 주`, `${filled}일, 목표 ${goal}일${isReached ? " 달성" : ""}`])}
      />
    </ChartCard>
  );
}
