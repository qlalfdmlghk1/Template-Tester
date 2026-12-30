import { Link } from "react-router-dom";
import AppIcon from "@/shared/ui/atoms/AppIcon/AppIcon";
import { cn } from "@/shared/lib/cn";
import type { CommuteQuestion } from "../model/commute";
import { DoneTag } from "./TaskCard";

const getTarget = (items: CommuteQuestion[]) => items.find((item) => !item.isDone) ?? items[0];
// 다음 주 질문은 아직 정해지지 않아 어느 것인지 넘기지 않는다
const getPath = (items: CommuteQuestion[]) => `/interview?read=${encodeURIComponent(getTarget(items.filter(({ question }) => question !== null))?.id ?? "")}`;

/** 이동할 때 볼 면접 질문. 할 일 카드와 달리 시간을 재지 않아 바탕 없이 둔다 */
export function CommuteCard({ items, isToday = false }: { items: CommuteQuestion[]; isToday?: boolean }) {
  const isDone = items.every((item) => item.isDone);
  return (
    <Link to={getPath(items)} className={cn("block px-3.5 py-3 rounded-md border hover:bg-gray-50", isToday && !isDone ? "border-2 border-primary" : "border-border")}>
      <span className="flex items-center justify-between gap-2 mb-1 text-sm font-semibold whitespace-nowrap text-purple-700">
        <span className="flex items-center gap-1.5">
          <AppIcon name="chat-bubble-left-right" size={16} />
          이동할 때
        </span>
        {isDone ? <DoneTag /> : isToday && <span className="text-primary">아직</span>}
      </span>
      <span className="block text-base font-semibold leading-snug text-text">{`면접 질문 ${items.length > 1 ? `${items.length}개` : "하나"} 보기`}</span>
      {items
        .filter(({ question }) => question !== null)
        .map((item) => (
          <span key={item.id} className={cn("mt-1 text-sm leading-snug text-textSecondary line-clamp-3", item.isDone && !isDone && "line-through")}>
            {item.question}
          </span>
        ))}
    </Link>
  );
}

/** 오늘 할 일 카드 안에서 공부와 나란히 보이는 한 줄 */
export function CommuteRow({ items }: { items: CommuteQuestion[] }) {
  const doneCount = items.filter(({ isDone }) => isDone).length;
  const isDone = doneCount === items.length;
  return (
    <div className="flex items-center gap-3 min-h-[60px] mt-2 px-4 rounded-md bg-hero-soft text-base">
      <span aria-hidden="true" className={cn("flex items-center justify-center shrink-0 w-6 h-6 rounded-full border-2 border-hero-ink", isDone && "bg-hero-ink text-hero")}>
        {isDone && <AppIcon name="check" size={16} />}
      </span>
      <span className={cn("flex-1 min-w-0 py-2", isDone ? "line-through" : "font-semibold")}>
        이동할 때 면접 질문 {items.length > 1 ? `${items.length}개` : "하나"} 보기
        {doneCount > 0 && !isDone && <span className="ml-1 font-normal whitespace-nowrap">({doneCount}개 봤어요)</span>}
        {isDone && <span className="sr-only">, 했어요</span>}
      </span>
      <Link to={getPath(items)} className="shrink-0 py-3 text-sm font-bold underline underline-offset-4">
        {isDone ? "다시 보기" : "열기"}
      </Link>
    </div>
  );
}

/** 시작을 누르지 않고 한 공부도 오늘 한 것으로 보여준다 */
export function DoneRow({ label, detail }: { label: string; detail?: string }) {
  return (
    <div className="flex items-center gap-3 min-h-[60px] mt-2 px-4 rounded-md bg-hero-soft text-base">
      <span aria-hidden="true" className="flex items-center justify-center shrink-0 w-6 h-6 rounded-full border-2 border-hero-ink bg-hero-ink text-hero">
        <AppIcon name="check" size={16} />
      </span>
      <span className="flex-1 min-w-0 py-2">
        <span className="line-through">{label}</span>
        <span className="sr-only">, 했어요</span>
        {detail && <span className="block text-sm">{detail}</span>}
      </span>
    </div>
  );
}
