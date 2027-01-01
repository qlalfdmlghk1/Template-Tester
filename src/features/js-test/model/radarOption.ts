import type { EChartsCoreOption } from "echarts/core";
import type { ChartTheme } from "@/shared/ui/molecules/AppChart";
import { MIN_SHAPE_TOPICS, getRate } from "@/entities/js-test/model/topicScore";
import type { TopicCount, TopicScore } from "@/entities/js-test/model/topicScore";

/** 양옆 이름의 너비가 달라 살짝 왼쪽에 둔다 */
const CENTER_X = 0.48;
/** 가운데는 어느 유형인지 알 수 없고, 이름 바깥의 빈 곳은 누른 것으로 보지 않는다 (px) */
const NEAREST_PX = 14;
const FARTHEST_PX = 190;

/** 팔각형에서 누른 곳이 어느 유형 쪽인지. 맨 위가 첫 유형이고 시계 방향으로 돈다 */
export function getTopicAt(x: number, y: number, width: number, height: number, count: number): number | null {
  const [dx, dy] = [x - width * CENTER_X, y - height / 2];
  const distance = Math.hypot(dx, dy);
  if (distance < NEAREST_PX || distance > FARTHEST_PX) return null;
  const turn = Math.atan2(dx, -dy) / (2 * Math.PI);
  return Math.round((turn + 1) * count) % count;
}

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

/** 이름 아래에 맞힌 수/푼 수. 진단 때와 달라졌으면 회색으로 앞에 적는다. 양옆에 오는 이름은 자리가 좁아 두 줄로 적는다 */
export function getAxisName({ name, test, now }: TopicScore, isSide = false): string {
  const hasChanged = test.correct !== now.correct;
  const counts = [hasChanged && `{test|${test.correct}/${test.solved} →}`, now.solved > 0 && `{now|${now.correct}/${now.solved}}`].filter(Boolean);
  const lines = wrapName(name).split("\n").map((line) => `{name|${line}}`);
  return [...lines, counts.length > 0 ? counts.join(isSide ? "\n" : " ") : "{test|아직 안 풂}"].join("\n");
}

/** 팔각형 눈금 위에 점과 선을 겹친다. 레이더 시리즈는 빈 값을 0으로 그려서, 같은 자리의 극좌표에 그린다. 진단 때가 비쳐 보이게 현재를 옅게 덮는다 */
export function getRadarOption(theme: ChartTheme, scores: TopicScore[]): EChartsCoreOption {
  const place = { center: [`${CENTER_X * 100}%`, "50%"], radius: "55%" };
  const text = { fontSize: 12, lineHeight: 17, align: "center" };
  const draw = (pick: (score: TopicScore) => TopicCount, color: string, width: number, opacity: number) => {
    const { points, isShape } = getShape(scores, pick);
    return {
      type: "line",
      coordinateSystem: "polar",
      data: points,
      symbol: "circle",
      symbolSize: 9,
      showSymbol: !isShape,
      showAllSymbol: true,
      // 100%인 곳이 테두리에서 잘리지 않게
      clip: false,
      silent: true,
      itemStyle: { color },
      lineStyle: { color, width, join: "round", opacity: isShape && width > 0 ? 1 : 0 },
      ...(isShape && { areaStyle: { color, opacity } }),
    };
  };
  // 레이더는 시계 반대로 돌아서, 뒤집어 넣어야 시계 방향이 된다
  const indicators = [scores[0], ...scores.slice(1).reverse()];

  return {
    radar: {
      ...place,
      shape: "polygon",
      splitNumber: 5,
      axisNameGap: 10,
      indicator: indicators.map((score) => ({ name: getAxisName(score, score.topic % 4 === 2), min: 0, max: 100 })),
      axisName: { rich: { name: { ...text, color: theme.text, fontWeight: 600 }, test: { ...text, color: theme.textMuted }, now: { ...text, color: theme.primary, fontWeight: 700 } } },
      axisLine: { lineStyle: { color: theme.line } },
      // 안쪽부터 20%씩이고, 목표인 80% 줄만 진하게 둔다
      splitLine: { lineStyle: { color: [theme.line, theme.line, theme.line, theme.line, theme.textMuted, theme.line] } },
      splitArea: { show: false },
    },
    polar: place,
    angleAxis: { type: "value", min: 0, max: 360, startAngle: 90, show: false },
    radiusAxis: { type: "value", min: 0, max: 100, show: false },
    series: [draw(({ test }) => test, theme.textMuted, 0, 0.35), draw(({ now }) => now, theme.primary, 2, 0.45)],
  };
}
