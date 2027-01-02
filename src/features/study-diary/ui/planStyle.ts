import type { DayPlan, StudyArea } from "../model/routine";

interface AreaStyle {
  label: string;
  /** 할 일 카드의 바탕과 분야 이름 */
  card: string;
  text: string;
  /** 분야를 나타내는 점 */
  dot: string;
  icon: string;
}

const AREAS: Record<StudyArea, AreaStyle> = {
  coding: { label: "코테", card: "bg-brand-soft", text: "text-brand-ink", dot: "#FF9A4D", icon: "code-bracket" },
  cs: { label: "CS", card: "bg-green-100", text: "text-green-800", dot: "#6FDB9A", icon: "book-open" },
  interview: { label: "면접", card: "bg-purple-100", text: "text-purple-700", dot: "#C79BFF", icon: "chat-bubble-left-right" },
  aice: { label: "AICE", card: "bg-yellow-100", text: "text-yellow-800", dot: "#FFD35C", icon: "chart-bar" },
};
const OTHER: AreaStyle = { label: "가볍게·채우기", card: "bg-gray-100", text: "text-textSecondary", dot: "#DCCFC6", icon: "pencil" };

export const getArea = (area: StudyArea | null) => (area ? AREAS[area] : OTHER);

export const EMPTY_TEXT: Record<DayPlan["status"], string> = {
  done: "학습 완료",
  madeUp: "금요일에 채웠어요",
  missed: "쉬어 갔어요",
  off: "쉬는 날",
  planned: "",
};
