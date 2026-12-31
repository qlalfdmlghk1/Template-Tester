import { useState } from "react";
import { cn } from "@/shared/lib/cn";
import type { AnswerView } from "@/entities/interview-answer/model/answerVersion";
import { getAskedLabel } from "../model/practice";
import { AnswerPanel } from "./AnswerPanel";
import type { VersionActions } from "./versionActions";

interface AnswerBrowserProps {
  items: AnswerView[];
  versionActions: VersionActions;
  onSave: (item: AnswerView, answer: string) => Promise<void>;
}

/** 넓은 화면에서 왼쪽 목록을 누르면 오른쪽에 답변이 나온다 */
export function AnswerBrowser({ items, versionActions, onSave }: AnswerBrowserProps) {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [drafts, setDrafts] = useState<Record<string, string | null>>({});
  const selected = items.find((item) => item.id === selectedId) ?? items[0];

  return (
    <div className="grid grid-cols-[320px_minmax(0,1fr)] h-[calc(100vh-120px)] min-h-[480px] mt-2 overflow-hidden bg-surface rounded-lg shadow-card">
      <ul aria-label="질문 목록" className="overflow-y-auto border-r border-border divide-y divide-border list-none">
        {items.map((item) => {
          const isSelected = item === selected;
          const isEditing = typeof drafts[item.id] === "string";
          return (
            <li key={item.id}>
              <button
                type="button"
                aria-current={isSelected ? "true" : undefined}
                onClick={() => setSelectedId(item.id)}
                className={cn("block w-full px-5 py-3.5 text-left transition-colors focus-visible:outline-offset-[-2px]", isSelected ? "bg-brand-soft" : "hover:bg-background")}
              >
                <span className={cn("block text-base leading-snug text-text", isSelected && "font-semibold")}>{item.question}</span>
                <span className={cn("block mt-1 text-sm", isSelected ? "text-brand-ink" : "text-textSecondary")}>
                  {[item.category, typeof item.askedBy === "string" && getAskedLabel(item.askedBy), item.isMissed ? "막힌 질문" : item.isCore && "핵심", item.isPerCompany && "회사별", isEditing ? "고치는 중" : !item.answer && "답변 없음"].filter(Boolean).join(" · ")}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
      {/* 질문을 바꾸면 맨 위부터 읽도록 새로 그린다 */}
      <section key={selected.id} aria-label="고른 질문" className="px-8 py-7 overflow-y-auto">
        <AnswerPanel
          item={selected}
          versionActions={versionActions}
          showsQuestion
          draft={drafts[selected.id] ?? null}
          onDraftChange={(draft) => setDrafts((prev) => ({ ...prev, [selected.id]: draft }))}
          onSave={(answer) => onSave(selected, answer)}
        />
      </section>
    </div>
  );
}
