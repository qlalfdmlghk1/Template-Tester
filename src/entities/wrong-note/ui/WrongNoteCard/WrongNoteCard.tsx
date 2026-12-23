import AppChip from "@/shared/ui/atoms/AppChip/AppChip";
import {
  getCategoryLabel,
  getGradeLabel,
  getLanguageLabel,
  getPlatformLabel,
  getResultLabel,
  getTagLabels,
} from "@/shared/lib/options";
import type { WrongNote } from "../../model/wrong-note.type";

interface WrongNoteCardProps {
  note: WrongNote;
  onOpen: () => void;
  /** 넘기지 않으면 삭제 버튼을 그리지 않는다 (친구 오답노트) */
  onDelete?: () => void;
  /** 친구 오답노트의 작성자 이름 */
  authorName?: string;
}

function getResultVariant(result: string) {
  if (result === "correct") return "success";
  return result === "timeout" ? "warning" : "error";
}

/**
 * 오답노트 목록 카드.
 * 색은 결과와 알고리즘에만 쓰고 플랫폼·등급·언어는 글자로 적는다 — 전부 칩이면 제목보다 칩이 먼저 보인다.
 */
export function WrongNoteCard({ note, onOpen, onDelete, authorName }: WrongNoteCardProps) {
  const source = [
    getPlatformLabel(note.platform),
    note.grade && getGradeLabel(note.platform, note.grade),
    getLanguageLabel(note.language),
  ].filter(Boolean);

  return (
    <div
      onClick={onOpen}
      className="p-4 sm:p-5 bg-surface border border-border rounded-lg shadow-card hover:border-primary transition-colors cursor-pointer"
    >
      {authorName && (
        <p className="mb-2 text-sm text-textSecondary">
          <span className="font-medium text-text">{authorName}</span>님의 오답노트
        </p>
      )}
      <div className="flex items-center gap-1.5">
        <AppChip variant={getResultVariant(note.result)}>{getResultLabel(note.result)}</AppChip>
        <AppChip variant="primary">{getCategoryLabel(note.category)}</AppChip>
        <span className="ml-auto text-xs text-textSecondary tabular-nums whitespace-nowrap">{note.date}</span>
      </div>

      <h3 className="mt-2.5 text-base sm:text-lg leading-snug font-semibold text-text">{note.title || "제목 없음"}</h3>
      <p className="mt-0.5 text-sm text-textSecondary">{source.join(" · ")}</p>

      {note.comment && <p className="mt-3 text-sm leading-relaxed text-text line-clamp-2">{note.comment}</p>}

      <div className="flex items-center gap-3 mt-3 pt-3 border-t border-border">
        <span className="flex-1 min-w-0 text-xs text-textSecondary truncate">{getTagLabels(note.tags).join(", ")}</span>
        {note.link && (
          <a
            href={note.link}
            target="_blank"
            rel="noopener noreferrer"
            onClick={(event) => event.stopPropagation()}
            className="shrink-0 py-1 text-sm font-medium text-primary hover:underline"
          >
            문제 보기
          </a>
        )}
        {onDelete && (
          <button
            type="button"
            aria-label="오답노트 삭제"
            onClick={(event) => {
              event.stopPropagation();
              onDelete();
            }}
            className="shrink-0 -m-1 p-2 text-textSecondary hover:text-error transition-colors"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
              />
            </svg>
          </button>
        )}
      </div>
    </div>
  );
}
