import type { WeekProgressItem } from "../model/weekProgress";
import { ProgressTiles } from "./ProgressTiles";

function getNote({ done, total, target, unit }: WeekProgressItem): string {
  if (done >= total) return "다 했어요!";
  if (target === 0) return "주말에 해요";
  return done >= target ? "오늘 몫 끝" : `오늘 ${target - done}${unit} 더`;
}

/** 이번 주에 하기로 한 것을 얼마나 했는지 한 줄로 */
export function WeekProgress({ items, isCompact, className }: { items: WeekProgressItem[]; isCompact?: boolean; className?: string }) {
  if (items.length === 0) return null;
  return <ProgressTiles label="이번 주 진도" isCompact={isCompact} items={items.map((item) => ({ ...item, note: getNote(item) }))} className={className} />;
}
