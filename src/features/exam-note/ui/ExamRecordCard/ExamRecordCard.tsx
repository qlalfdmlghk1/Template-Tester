import { cn } from "@/shared/lib/cn";
import { toKstDateKey } from "@/shared/lib/date";
import type { ExamRecord } from "@/entities/exam-note/model/exam-note.type";

/** 이보다 낮으면 약한 주제로 표시한다 (시험지의 기준과 같다) */
const WEAK_RATE = 0.7;

function formatDuration(seconds: number | null): string {
  if (seconds === null) return "";
  return seconds < 60 ? ` · ${seconds}초` : ` · ${Math.floor(seconds / 60)}분`;
}

/** 시험 한 회차의 점수와 주제별 정답률 */
export function ExamRecordCard({ record }: { record: ExamRecord }) {
  return (
    <li className="p-4 sm:p-5 bg-surface border border-border rounded-lg shadow-card">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="text-base font-semibold text-text">{record.title}</h3>
          <p className="mt-0.5 text-xs text-textSecondary">
            {toKstDateKey(new Date(record.takenAt)).replaceAll("-", ".")}
            {formatDuration(record.durationSec)}
          </p>
        </div>
        <p className="shrink-0 text-2xl leading-none font-bold text-text tabular-nums">
          {record.correct}
          <span className="text-sm font-medium text-textSecondary"> / {record.total}</span>
        </p>
      </div>

      {record.topics.length > 0 && (
        <ul className="flex flex-col gap-2.5 mt-4 list-none">
          {record.topics.map((topic) => {
            const rate = topic.correct / topic.total;
            const isWeak = rate < WEAK_RATE;

            return (
              <li key={topic.name} className="grid grid-cols-[6.5rem_1fr_2.75rem] items-center gap-2 text-sm">
                <span className={cn("truncate", isWeak ? "font-semibold text-error" : "text-text")}>{topic.name}</span>
                <span className="h-2 bg-border rounded-full overflow-hidden">
                  <span
                    className={cn("block h-full rounded-full", isWeak ? "bg-red-500" : "bg-primary")}
                    style={{ width: `${rate * 100}%` }}
                  />
                </span>
                <span className="text-right text-textSecondary tabular-nums">
                  {topic.correct} / {topic.total}
                </span>
              </li>
            );
          })}
        </ul>
      )}
    </li>
  );
}
