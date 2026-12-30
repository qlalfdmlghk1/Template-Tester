import type { DayPlan, StudyArea } from "../model/routine";

interface AreaStyle {
  label: string;
  /** 할 일 카드의 바탕과 분야 이름 */
  card: string;
  text: string;
  /** 밤하늘 위의 블록. 화면 모드가 바뀌어도 하늘은 그대로라 색을 고정한다 */
  block: string;
  icon: string;
}

const AREAS: Record<StudyArea, AreaStyle> = {
  coding: { label: "코테", card: "bg-brand-soft", text: "text-brand-ink", block: "#FF9A4D", icon: "code-bracket" },
  cs: { label: "CS", card: "bg-green-100", text: "text-green-800", block: "#6FDB9A", icon: "book-open" },
  interview: { label: "면접", card: "bg-purple-100", text: "text-purple-700", block: "#C79BFF", icon: "chat-bubble-left-right" },
  aice: { label: "AICE", card: "bg-yellow-100", text: "text-yellow-800", block: "#FFD35C", icon: "chart-bar" },
};
const OTHER: AreaStyle = { label: "가볍게·채우기", card: "bg-gray-100", text: "text-textSecondary", block: "#DCCFC6", icon: "pencil" };

export const getArea = (area: StudyArea | null) => (area ? AREAS[area] : OTHER);

export const EMPTY_TEXT: Record<DayPlan["status"], string> = {
  done: "공부했어요",
  madeUp: "금요일에 채웠어요",
  missed: "쉬어 갔어요",
  off: "쉬는 날",
  planned: "",
};
