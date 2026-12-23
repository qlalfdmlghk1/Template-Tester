import { cn } from "@/shared/lib/cn";
import { toKstDateKey } from "@/shared/lib/date";
import type { ExamRecord } from "@/entities/exam-note/model/exam-note.type";
import { ScoreRing } from "../ScoreRing";

/** 이보다 낮으면 약한 주제로 표시한다 (시험지의 기준과 같다) */
const WEAK_RATE = 0.7;

function formatTakenAt(record: ExamRecord): string {
  const [, month, day] = toKstDateKey(new Date(record.takenAt)).split("-").map(Number);
  const date = `${month}월 ${day}일`;
  if (record.durationSec === null) return date;
  return `${date} · ${record.durationSec < 60 ? `${record.durationSec}초` : `${Math.floor(record.durationSec / 60)}분`}`;
}

/** 시험 한 회차의 점수와 주제별 정답률 */
export function ExamRecordCard({ record }: { record: ExamRecord }) {
  const weakTopics = record.topics.filter((topic) => topic.correct / topic.total < WEAK_RATE);

  return (
    <li className="p-6 bg-surface rounded-lg shadow-card">
      <div className="flex items-center gap-4">
        <ScoreRing correct={record.correct} total={record.total} />
        <div className="min-w-0">
          <h3 className="text-lg leading-snug font-bold tracking-tight text-text">{record.title}</h3>
          <p className="mt-0.5 text-sm text-textSecondary">
            {record.total}문제 · {formatTakenAt(record)}
          </p>
          {weakTopics.length > 0 && (
            <p className="mt-1 text-sm font-semibold text-red-600">
              {weakTopics.map((topic) => topic.name).join(", ")} 약해요
            </p>
          )}
        </div>
      </div>

      {record.topics.length > 0 && (
        <ul className="grid grid-cols-2 gap-x-5 gap-y-4 mt-6 list-none">
          {record.topics.map((topic) => {
            const rate = topic.correct / topic.total;
            const isWeak = rate < WEAK_RATE;

            return (
              <li key={topic.name}>
                <span className="flex justify-between gap-2 text-sm">
                  <span className="font-medium text-text truncate">{topic.name}</span>
                  <span className={cn("shrink-0 tabular-nums", isWeak ? "font-semibold text-red-600" : "text-textSecondary")}>
                    {topic.correct}/{topic.total}
                  </span>
                </span>
                <span className="block h-1.5 mt-1.5 bg-gray-100 rounded-full overflow-hidden">
                  <span
                    className={cn("block h-full rounded-full", isWeak ? "bg-red-500" : "bg-primary")}
                    style={{ width: `${rate * 100}%` }}
                  />
                </span>
              </li>
            );
          })}
        </ul>
      )}
    </li>
  );
}
