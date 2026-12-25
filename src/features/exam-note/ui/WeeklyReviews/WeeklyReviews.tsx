import { useMemo } from "react";
import { AppChart, ChartCard, getBarOption } from "@/shared/ui/molecules/AppChart";
import type { ChartTheme } from "@/shared/ui/molecules/AppChart";

/** 주마다 다시 푼 문제 수. 이번 주만 진하게 그린다 */
export function WeeklyReviews({ weeks }: { weeks: { label: string; count: number }[] }) {
  const getOption = useMemo(() => {
    const items = weeks.map(({ label, count }, index) => ({ name: label, value: count, isStrong: index === weeks.length - 1 }));
    return (theme: ChartTheme) => getBarOption(theme, items, { unit: "문제" });
  }, [weeks]);

  return (
    <ChartCard title="주별 다시 푼 문제" description={weeks.length > 0 ? "진한 막대는 이번 주예요" : undefined}>
      {weeks.length === 0 ? (
        <p className="py-6 text-sm text-textSecondary">오답을 다시 풀면 주마다 얼마나 풀었는지 보여요.</p>
      ) : (
        <AppChart label="주별 다시 푼 문제 수" height={200} getOption={getOption} rows={weeks.map(({ label, count }) => [`${label} 주`, `${count}문제`])} />
      )}
    </ChartCard>
  );
}
