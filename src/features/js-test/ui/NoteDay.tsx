import { useState } from "react";
import type { ReactNode } from "react";
import { getTopicNames } from "@/entities/js-test/model/jsTest";

interface NoteDayProps {
  day: number;
  ids: string[];
  passedCount: number;
  isFirst: boolean;
  children: ReactNode;
}

/** 하루에 외울 문법 묶음. 외울 차례인 묶음만 펼쳐 둔다 */
export function NoteDay({ day, ids, passedCount, isFirst, children }: NoteDayProps) {
  // 다 외운 순간 접히면 화면이 튀므로 처음 열 때만 정한다
  const [isOpen, setIsOpen] = useState(isFirst);
  return (
    <details open={isOpen} onToggle={(event) => setIsOpen(event.currentTarget.open)}>
      <summary className="px-5 py-4 bg-surface rounded-lg shadow-card cursor-pointer text-base text-text">
        <span className="font-bold">{day}일차</span> {getTopicNames(ids).join(", ")}
        <span className="block mt-0.5 text-sm text-textSecondary tabular-nums">
          {passedCount === ids.length ? "다 외웠어요" : `${ids.length}개 중 ${passedCount}개 외웠어요`}
        </span>
      </summary>
      {isOpen && <ul className="flex flex-col gap-3 sm:gap-4 mt-3 mb-3 list-none">{children}</ul>}
    </details>
  );
}
