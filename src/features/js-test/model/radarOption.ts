import type { EChartsCoreOption } from "echarts/core";
import type { ChartTheme } from "@/shared/ui/molecules/AppChart";
import { MIN_SHAPE_TOPICS, getRate } from "@/entities/js-test/model/topicScore";
import type { TopicCount, TopicScore } from "@/entities/js-test/model/topicScore";

type Point = [rate: number, angle: number];

/** 푼 유형만 이은 점. 안 푼 유형은 0%로 그리지 않고 건너뛴다. 도형이면 처음 점으로 되돌아온다 */
export function getShape(scores: TopicScore[], pick: (score: TopicScore) => TopicCount): { points: Point[]; isShape: boolean } {
  const points = scores.flatMap((score, index): Point[] => {
    const rate = getRate(pick(score));
    return rate === null ? [] : [[rate, (index * 360) / scores.length]];
  });
  const isShape = points.length >= MIN_SHAPE_TOPICS;
  return { points: isShape ? [...points, points[0]] : points, isShape };
}

/** 좁은 화면에서도 겹치지 않게 긴 이름은 마지막 가운뎃점에서 줄을 바꾼다 */
const wrapName = (name: string) => (name.split("·").length > 2 ? name.replace(/·([^·]*)$/, "·\n$1") : name);

/** 이름 아래에 맞힌 수/푼 수. 회색은 진단, 주황은 재시험. 양옆에 오는 이름은 자리가 좁아 두 줄로 적는다 */
export function getAxisName({ name, test, retest }: TopicScore, isSide = false): string {
  const counts = [test.solved > 0 && `{test|${test.correct}/${test.solved}}`, retest.solved > 0 && `{retest|${retest.correct}/${retest.solved}}`].filter(Boolean);
  const lines = wrapName(name).split("\n").map((line) => `{name|${line}}`);
  return [...lines, counts.length > 0 ? counts.join(isSide ? "\n" : "{test|  }") : "{test|아직 안 풂}"].join("\n");
}

/** 팔각형 눈금 위에 점과 선을 겹친다. 레이더 시리즈는 빈 값을 0으로 그려서, 같은 자리의 극좌표에 그린다 */
export function getRadarOption(theme: ChartTheme, scores: TopicScore[]): EChartsCoreOption {
  const place = { center: ["48%", "50%"], radius: "55%" };
  const text = { fontSize: 12, lineHeight: 17, align: "center" };
  const draw = (pick: (score: TopicScore) => TopicCount, color: string, line: object, symbolSize: number) => {
    const { points, isShape } = getShape(scores, pick);
    return {
      type: "line",
      coordinateSystem: "polar",
      data: points,
      symbol: "circle",
      symbolSize: isShape ? symbolSize : symbolSize + 3,
      showAllSymbol: true,
      // 100%인 점이 테두리에서 잘리지 않게
      clip: false,
      silent: true,
      itemStyle: { color },
      lineStyle: { color, ...line, ...(!isShape && { opacity: 0 }) },
    };
  };
  // 레이더는 시계 반대로 돌아서, 뒤집어 넣어야 시계 방향이 된다
  const indicators = [scores[0], ...scores.slice(1).reverse()];

  return {
    radar: {
      ...place,
      shape: "polygon",
      splitNumber: 4,
      axisNameGap: 10,
      indicator: indicators.map((score) => ({ name: getAxisName(score, score.topic % 4 === 2), min: 0, max: 100 })),
      axisName: { rich: { name: { ...text, color: theme.text, fontWeight: 600 }, test: { ...text, color: theme.textMuted }, retest: { ...text, color: theme.primary, fontWeight: 700 } } },
      axisLine: { lineStyle: { color: theme.line } },
      splitLine: { lineStyle: { color: theme.line } },
      splitArea: { show: false },
    },
    polar: place,
    angleAxis: { type: "value", min: 0, max: 360, startAngle: 90, show: false },
    radiusAxis: { type: "value", min: 0, max: 100, show: false },
    series: [draw(({ test }) => test, theme.textMuted, { width: 2, type: "dashed" }, 5), draw(({ retest }) => retest, theme.primary, { width: 3, type: "solid" }, 7)],
  };
}
