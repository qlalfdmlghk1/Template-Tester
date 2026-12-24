import type { EChartsCoreOption } from "echarts/core";
import type { ChartTheme } from "./chartTheme";

export interface BarItem {
  name: string;
  value: number;
  /** false면 옅게 그린다 */
  isStrong?: boolean;
}

interface BarOptions {
  /** 값 뒤에 붙는 말 ("문제", "%") */
  unit: string;
  /** 이름이 길면 가로 막대로 */
  isHorizontal?: boolean;
  max?: number;
}

/** 막대 하나에 값 하나인 차트. 값을 막대 끝에 바로 적으므로 눈금은 그리지 않는다 */
export function getBarOption(theme: ChartTheme, items: BarItem[], { unit, isHorizontal = false, max }: BarOptions): EChartsCoreOption {
  const nameAxis = {
    type: "category",
    data: items.map((item) => item.name),
    axisTick: { show: false },
    axisLine: { show: !isHorizontal, lineStyle: { color: theme.line } },
    axisLabel: { color: theme.textMuted, fontSize: 12, interval: 0, ...(isHorizontal && { width: 92, overflow: "truncate" }) },
  };
  const valueAxis = { type: "value", show: false, min: 0, max: max ?? "dataMax" };

  // 축 이름이 차트 밖으로 잘리지 않게 안쪽으로 맞춘다
  const fit = { outerBoundsMode: "same", outerBoundsContain: "axisLabel" };

  return {
    grid: isHorizontal ? { left: 0, right: 44, top: 0, bottom: 0, ...fit } : { left: 0, right: 0, top: 22, bottom: 0, ...fit },
    // 가로 막대는 아래부터 쌓이므로 뒤집어 첫 항목을 위에 둔다
    xAxis: isHorizontal ? valueAxis : nameAxis,
    yAxis: isHorizontal ? { ...nameAxis, inverse: true } : valueAxis,
    tooltip: {
      trigger: "axis",
      axisPointer: { type: "none" },
      confine: true,
      backgroundColor: theme.surface,
      borderColor: theme.line,
      textStyle: { color: theme.text, fontSize: 13 },
      valueFormatter: (value: unknown) => `${value}${unit}`,
    },
    series: [
      {
        type: "bar",
        barMaxWidth: isHorizontal ? 14 : 28,
        data: items.map((item) => ({
          value: item.value,
          itemStyle: {
            color: item.isStrong === false ? theme.muted : theme.primary,
            borderRadius: isHorizontal ? [0, 4, 4, 0] : [4, 4, 0, 0],
          },
        })),
        label: {
          show: true,
          position: isHorizontal ? "right" : "top",
          color: theme.text,
          fontSize: 12,
          fontWeight: 600,
          formatter: isHorizontal ? `{c}${unit}` : "{c}",
        },
      },
    ],
  };
}
