import { Component, Suspense, lazy } from "react";
import type { ReactNode } from "react";
import type { EChartsCoreOption } from "echarts/core";
import type { ChartTheme } from "./chartTheme";

const ChartCanvas = lazy(() => import("./ChartCanvas"));

export interface AppChartProps {
  /** 차트가 보여 주는 것. 스크린리더가 표 제목으로 읽는다 */
  label: string;
  /** px */
  height: number;
  /** 색을 받아 ECharts 설정을 만든다. 데이터가 그대로면 같은 함수를 넘긴다 (useMemo·useCallback) */
  getOption: (theme: ChartTheme) => EChartsCoreOption;
  /** 차트와 같은 값 — [이름, 값]. 차트를 볼 수 없을 때 표로 읽힌다 */
  rows: [string, string][];
}

/** 차트 파일을 못 받아도 화면 전체가 멈추지 않게 표를 대신 보여준다 */
class ChartBoundary extends Component<{ fallback: ReactNode; children: ReactNode }, { hasError: boolean }> {
  state = { hasError: false };

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  render() {
    return this.state.hasError ? this.props.fallback : this.props.children;
  }
}

function DataTable({ label, rows, className }: Pick<AppChartProps, "label" | "rows"> & { className?: string }) {
  return (
    <table className={className}>
      <caption className="sr-only">{label}</caption>
      <tbody>
        {rows.map(([name, value], index) => (
          <tr key={`${name}-${index}`}>
            <th scope="row" className="py-1 pr-4 text-left font-normal text-textSecondary">
              {name}
            </th>
            <td className="py-1 text-right font-semibold text-text tabular-nums">{value}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/** 차트 — ECharts는 처음 그릴 때 따로 내려받는다 */
export default function AppChart({ label, height, getOption, rows }: AppChartProps) {
  return (
    <ChartBoundary fallback={<DataTable label={label} rows={rows} className="w-full text-sm" />}>
      {/* sr-only 표가 본문 높이를 늘리지 않게 기준점을 둔다 */}
      <div className="relative">
        <div aria-hidden="true" style={{ height }}>
          <Suspense fallback={<div className="w-full h-full rounded-md bg-gray-100 motion-safe:animate-pulse" />}>
            <ChartCanvas getOption={getOption} />
          </Suspense>
        </div>
        <div className="sr-only">
          <DataTable label={label} rows={rows} />
        </div>
      </div>
    </ChartBoundary>
  );
}
