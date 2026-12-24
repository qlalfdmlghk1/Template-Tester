import { useMemo, useState } from "react";
import AppSelect from "@/shared/ui/atoms/AppSelect/AppSelect";
import { AppChart, ChartCard } from "@/shared/ui/molecules/AppChart";
import type { ChartTheme } from "@/shared/ui/molecules/AppChart";
import type { ExamRecord } from "@/entities/exam-note/model/exam-note.type";
import { getExamTrends } from "../../model/examStats";

/** 같은 시험을 다시 봤을 때의 점수 변화 */
export function ExamTrend({ records }: { records: ExamRecord[] }) {
  const trends = useMemo(() => getExamTrends(records), [records]);
  const [title, setTitle] = useState("");
  const trend = trends.find((item) => item.title === title) ?? trends[0];

  const getOption = useMemo(() => {
    const attempts = trend?.attempts ?? [];
    return (theme: ChartTheme) => ({
      grid: { left: 0, right: 12, top: 28, bottom: 0, outerBoundsMode: "same", outerBoundsContain: "axisLabel" },
      xAxis: {
        type: "category",
        data: attempts.map((attempt) => attempt.label),
        axisTick: { show: false },
        axisLine: { lineStyle: { color: theme.line } },
        axisLabel: { color: theme.textMuted, fontSize: 12 },
      },
      yAxis: {
        type: "value",
        min: 0,
        max: 100,
        interval: 50,
        axisLabel: { color: theme.textMuted, fontSize: 12, formatter: "{value}%" },
        splitLine: { lineStyle: { color: theme.line } },
      },
      tooltip: {
        trigger: "axis",
        confine: true,
        backgroundColor: theme.surface,
        borderColor: theme.line,
        textStyle: { color: theme.text, fontSize: 13 },
        axisPointer: { lineStyle: { color: theme.line } },
        valueFormatter: (value: unknown) => `${value}%`,
      },
      series: [
        {
          type: "line",
          data: attempts.map((attempt) => attempt.rate),
          symbol: "circle",
          symbolSize: 9,
          lineStyle: { width: 2, color: theme.primary },
          itemStyle: { color: theme.primary, borderColor: theme.surface, borderWidth: 2 },
          // 회차가 많아지면 숫자가 겹치므로 겹치는 것은 숨긴다. 값은 눌러서 볼 수 있다
          label: { show: true, position: "top", formatter: "{c}%", color: theme.text, fontSize: 12, fontWeight: 600 },
          labelLayout: { hideOverlap: true },
        },
      ],
    });
  }, [trend]);

  return (
    <ChartCard title="점수 변화" description={trends.length === 1 ? trend.title : undefined}>
      {!trend ? (
        <p className="py-6 text-sm text-textSecondary">같은 시험을 한 번 더 보면 점수가 어떻게 변했는지 보여요.</p>
      ) : (
        <>
          {trends.length > 1 && (
            <AppSelect
              className="mb-4"
              ariaLabel="시험 고르기"
              options={trends.map((item) => ({ value: item.title, label: item.title }))}
              value={trend.title}
              onChange={(value) => setTitle(String(value))}
            />
          )}
          <AppChart
            label={`${trend.title} 정답률 변화`}
            height={200}
            getOption={getOption}
            rows={trend.attempts.map(({ label, correct, total, rate }) => [label, `${rate}% (${correct}/${total})`])}
          />
        </>
      )}
    </ChartCard>
  );
}
