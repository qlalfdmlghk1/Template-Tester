import { Link } from "react-router-dom";
import AppIcon from "@/shared/ui/atoms/AppIcon/AppIcon";
import { cn } from "@/shared/lib/cn";
import type { CommuteQuestion } from "../model/commute";

/** 이동할 때 볼 면접 질문. 할 일 카드와 달리 시간을 재지 않아 바탕 없이 둔다 */
export function CommuteCard({ items }: { items: CommuteQuestion[] }) {
  const isDone = items.every((item) => item.isDone);
  const questions = items.filter(({ question }) => question !== null);
  // 다음 주 질문은 아직 정해지지 않아 어느 것인지 넘기지 않는다
  const target = questions.find((item) => !item.isDone) ?? questions[0];
  return (
    <Link to={`/interview?read=${encodeURIComponent(target?.id ?? "")}`} className="block px-3.5 py-3 rounded-md border border-border hover:bg-gray-50">
      <span className="flex items-center justify-between gap-2 mb-1 text-sm font-semibold whitespace-nowrap text-purple-700">
        이동할 때
        {isDone && <AppIcon name="check" size={16} />}
      </span>
      <span className="block text-base font-semibold leading-snug text-text">{isDone ? "면접 질문 봤어요" : `면접 질문 ${items.length > 1 ? `${items.length}개` : "하나"} 보기`}</span>
      {questions.map((item) => (
        <span key={item.id} className={cn("mt-1 text-sm leading-snug text-textSecondary line-clamp-3", item.isDone && !isDone && "line-through")}>
          {item.question}
        </span>
      ))}
    </Link>
  );
}
