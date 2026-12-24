/** 차트가 쓰는 색 — 화면과 같은 CSS 변수에서 읽어 다크 모드도 함께 바뀐다 */
export interface ChartTheme {
  primary: string;
  /** 강조하지 않는 막대 */
  muted: string;
  /** 값이 없는 칸 */
  empty: string;
  /** 적음 → 많음. 바탕색에서 메인 색으로 진해진다 */
  levels: string[];
  surface: string;
  line: string;
  text: string;
  textMuted: string;
  fontFamily: string;
}

function toRgb(hex: string): number[] {
  const value = hex.replace("#", "");
  const full = value.length === 3 ? [...value].map((char) => char + char).join("") : value;
  return [0, 2, 4].map((start) => parseInt(full.slice(start, start + 2), 16));
}

/** 두 색을 섞는다. ratio가 1이면 to */
export function mixColor(from: string, to: string, ratio: number): string {
  const [a, b] = [toRgb(from), toRgb(to)];
  return `#${a.map((value, index) => Math.round(value + (b[index] - value) * ratio).toString(16).padStart(2, "0")).join("")}`;
}

export function readChartTheme(): ChartTheme {
  const style = getComputedStyle(document.documentElement);
  const read = (name: string, fallback: string) => {
    const value = style.getPropertyValue(name).trim();
    return /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(value) ? value : fallback;
  };
  const primary = read("--brand", "#0F766E");
  const surface = read("--color-surface", "#FFFFFF");

  return {
    primary,
    surface,
    muted: mixColor(surface, primary, 0.35),
    empty: read("--color-gray-100", "#EAF3F0"),
    levels: [0.3, 0.52, 0.76, 1].map((ratio) => mixColor(surface, primary, ratio)),
    line: read("--color-border", "#DCE9E5"),
    text: read("--color-text", "#17302C"),
    textMuted: read("--color-text-secondary", "#506661"),
    fontFamily: getComputedStyle(document.body).fontFamily,
  };
}
