import { useEffect, useRef } from "react";
import { BarChart, HeatmapChart, LineChart } from "echarts/charts";
import { CalendarComponent, GridComponent, MarkLineComponent, PolarComponent, RadarComponent, TooltipComponent } from "echarts/components";
import { init, use as registerParts } from "echarts/core";
import type { EChartsCoreOption, EChartsType } from "echarts/core";
import { SVGRenderer } from "echarts/renderers";
import { readChartTheme } from "./chartTheme";
import type { ChartTheme } from "./chartTheme";

// 쓰는 조각만 담아 용량을 줄인다. 새 차트 종류가 필요하면 여기에 더한다
registerParts([BarChart, LineChart, HeatmapChart, GridComponent, CalendarComponent, MarkLineComponent, PolarComponent, RadarComponent, TooltipComponent, SVGRenderer]);

interface ChartCanvasProps {
  getOption: (theme: ChartTheme) => EChartsCoreOption;
}

/** ECharts를 그리는 곳. AppChart가 필요할 때만 불러온다 */
export default function ChartCanvas({ getOption }: ChartCanvasProps) {
  const boxRef = useRef<HTMLDivElement>(null);
  const chartRef = useRef<EChartsType | null>(null);
  const getOptionRef = useRef(getOption);

  const drawRef = useRef(() => {
    const theme = readChartTheme();
    chartRef.current?.setOption(
      {
        animationDuration: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 400,
        textStyle: { fontFamily: theme.fontFamily, color: theme.textMuted },
        ...getOptionRef.current(theme),
      },
      true,
    );
  });

  useEffect(() => {
    const box = boxRef.current;
    if (!box) return;

    const chart = init(box, null, { renderer: "svg" });
    chartRef.current = chart;
    drawRef.current();

    const resizeObserver = new ResizeObserver(() => chart.resize());
    resizeObserver.observe(box);
    // 다크 모드로 바꾸면 색을 다시 읽는다
    const themeObserver = new MutationObserver(() => drawRef.current());
    themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });

    return () => {
      resizeObserver.disconnect();
      themeObserver.disconnect();
      chart.dispose();
      chartRef.current = null;
    };
  }, []);

  useEffect(() => {
    getOptionRef.current = getOption;
    drawRef.current();
  }, [getOption]);

  return <div ref={boxRef} className="w-full h-full" />;
}
