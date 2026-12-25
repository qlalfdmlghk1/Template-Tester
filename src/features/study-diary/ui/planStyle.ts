import type { DayPlan, StudyArea } from "../model/routine";

interface AreaStyle {
  label: string;
  /** 할 일 카드의 바탕과 분야 이름 */
  card: string;
  text: string;
  /** 시간 막대 */
  bar: string;
}

const AREAS: Record<StudyArea, AreaStyle> = {
  coding: { label: "코테", card: "bg-brand-soft", text: "text-brand-ink", bar: "bg-hero" },
  cs: { label: "CS", card: "bg-green-100", text: "text-green-800", bar: "bg-green-400" },
  interview: { label: "면접", card: "bg-purple-100", text: "text-purple-700", bar: "bg-purple-400" },
  aice: { label: "AICE", card: "bg-yellow-100", text: "text-yellow-800", bar: "bg-yellow-400" },
};
const OTHER: AreaStyle = { label: "가볍게·채우기", card: "bg-gray-100", text: "text-textSecondary", bar: "bg-gray-300" };

export const getArea = (area: StudyArea | null) => (area ? AREAS[area] : OTHER);

export const EMPTY_TEXT: Record<DayPlan["status"], string> = {
  done: "공부했어요",
  madeUp: "금요일에 채웠어요",
  missed: "쉬어 갔어요",
  off: "쉬는 날",
  planned: "",
};
