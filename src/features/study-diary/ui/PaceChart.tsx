import { useMemo } from "react";
import { AppChart } from "@/shared/ui/molecules/AppChart";
import type { ChartTheme } from "@/shared/ui/molecules/AppChart";
import { parseDateKey } from "@/shared/lib/date";
import { CODING_END } from "../model/codingPlan";
import { formatDay } from "../model/pace";
import type { PacePoint } from "../model/pace";

const SERIES: { key: "plan" | "actual" | "forecast"; label: string; swatch: string }[] = [
  { key: "actual", label: "실제로 한 것", swatch: "border-t-[3px] border-solid border-primary" },
  { key: "forecast", label: "계획만큼 하면", swatch: "border-t-2 border-dashed border-primary" },
  { key: "plan", label: "처음 계획", swatch: "border-t-2 border-solid border-gray-400" },
];

const toLabel = (dateKey: string) => {
  const { month, day } = parseDateKey(dateKey);
  return `${month}/${day}`;
};

/** 아직 계획과 달라진 것이 없으면 두 계획 선이 똑같이 겹친다 */
const isOnlyPlan = (points: PacePoint[]) => points.every(({ plan, actual, forecast }) => !actual && (forecast === null || forecast === plan));

/** 코드트리를 날마다 몇 문제까지 했는지. 실제 선이 계획 선보다 위면 앞선 것이다 */
export function PaceChart({ points }: { points: PacePoint[] }) {
  const series = useMemo(() => (isOnlyPlan(points) ? [{ ...SERIES[1], key: "plan" as const, label: "앞으로 할 계획" }] : SERIES), [points]);
  const isPlanOnly = series.length === 1;
  const getOption = useMemo(
    () => (theme: ChartTheme) => {
      const colors = { plan: isPlanOnly ? theme.primary : theme.textMuted, actual: theme.primary, forecast: theme.primary };
      return {
        grid: { left: 4, right: 12, top: 24, bottom: 4, containLabel: true },
        tooltip: {
          trigger: "axis",
          backgroundColor: theme.surface,
          borderColor: theme.line,
          textStyle: { color: theme.text, fontFamily: theme.fontFamily },
          valueFormatter: (value: unknown) => (typeof value === "number" ? `${value}문제` : "-"),
        },
        xAxis: {
          type: "category",
          data: points.map(({ dateKey }) => toLabel(dateKey)),
          axisLine: { lineStyle: { color: theme.line } },
          axisTick: { show: false },
          axisLabel: { color: theme.textMuted, interval: (index: number) => index % 14 === 0 },
        },
        yAxis: { type: "value", splitNumber: 3, axisLabel: { color: theme.textMuted }, splitLine: { lineStyle: { color: theme.line } } },
        series: series.map(({ key, label }) => ({
          name: label,
          type: "line",
          data: points.map((point) => point[key]),
          symbol: "none",
          color: colors[key],
          z: key === "actual" ? 3 : 2,
          lineStyle: { width: key === "actual" ? 3 : 2, type: key === "forecast" || isPlanOnly ? "dashed" : "solid", opacity: key === "plan" && !isPlanOnly ? 0.6 : 1 },
          ...((key === "actual" || isPlanOnly) && { areaStyle: { opacity: 0.1 } }),
          ...(key === "plan" && {
            markLine: {
              silent: true,
              symbol: "none",
              label: { formatter: "목표", color: theme.textMuted },
              lineStyle: { color: theme.textMuted, type: "dashed", width: 1 },
              data: [{ xAxis: toLabel(CODING_END) }],
            },
          }),
        })),
      };
    },
    [points, series, isPlanOnly],
  );

  const last = <Key extends "actual" | "forecast">(key: Key) => points.filter((point) => point[key] !== null).at(-1);
  const [actual, forecast] = [last("actual"), last("forecast")];

  return (
    <div>
      <p className="mb-4 text-sm text-textSecondary">{isPlanOnly ? `${formatDay(points[0].dateKey)}부터 시작해요. 문제를 풀면 실제로 한 선이 생겨요` : "실제로 한 선이 계획 선보다 위에 있으면 앞서 있는 거예요"}</p>
      <ul className="flex flex-wrap gap-x-4 gap-y-1 mb-2 list-none text-sm text-textSecondary">
        {series.map(({ key, label, swatch }) => (
          <li key={key} className="flex items-center gap-1.5">
            <span aria-hidden="true" className={`w-5 ${swatch}`} />
            {label}
          </li>
        ))}
      </ul>
      <AppChart
        label="코드트리에서 한 문제 수"
        height={260}
        getOption={getOption}
        rows={[
          ["실제로 한 것", `${actual?.actual ?? 0}문제`],
          ["처음 계획", `${formatDay(points.find(({ plan }) => plan === points.at(-1)?.plan)?.dateKey ?? CODING_END)}까지 ${points.at(-1)?.plan ?? 0}문제`],
          ["계획만큼 하면", forecast ? `${formatDay(forecast.dateKey)}까지 ${forecast.forecast}문제` : "다 했어요"],
        ]}
      />
    </div>
  );
}
