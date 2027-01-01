import AppIcon from "@/shared/ui/atoms/AppIcon/AppIcon";
import type { Mastery } from "../../model/schedule";

interface TopicMasteryProps {
  all: Mastery;
  topics: (Mastery & { name: string })[];
  /** 주제를 누르면 그 주제의 문제를 보여준다 */
  onSelect: (topic: string) => void;
}

const LEGEND = [
  { label: "학습 완료", color: "bg-primary" },
  { label: "학습 중", color: "bg-hero-soft" },
  { label: "미학습", color: "bg-gray-200" },
];

function MasteryBar({ mastery, className }: { mastery: Mastery; className: string }) {
  const percent = (count: number) => `${(count / Math.max(1, mastery.total)) * 100}%`;
  return (
    <span aria-hidden="true" className={`flex overflow-hidden rounded-full bg-gray-200 ${className}`}>
      <span className="bg-primary" style={{ width: percent(mastery.learned) }} />
      <span className="bg-hero-soft" style={{ width: percent(mastery.practicing) }} />
    </span>
  );
}

/** 오답을 얼마나 익혔는지 전체와 주제별로 보여준다 */
export function TopicMastery({ all, topics, onSelect }: TopicMasteryProps) {
  return (
    <section aria-label="학습 성취도" className="p-5 bg-surface rounded-lg shadow-card">
      <h2 className="text-lg font-bold tracking-tight text-text">
        {all.total}문제 중 <span className="text-primary">{all.learned}문제</span> 학습 완료
      </h2>
      <MasteryBar mastery={all} className="h-3.5 mt-3" />
      <ul className="flex flex-wrap gap-x-4 gap-y-1 mt-2.5 list-none text-sm text-textSecondary tabular-nums">
        {LEGEND.map(({ label, color }, index) => (
          <li key={label} className="flex items-center gap-1.5">
            <span className={`w-2.5 h-2.5 rounded-full ${color}`} />
            {label} {[all.learned, all.practicing, all.fresh][index]}
          </li>
        ))}
      </ul>

      <h3 className="mt-6 text-base font-bold text-text">영역별 성취도</h3>
      <ul className="mt-1 -mx-2 list-none sm:grid sm:grid-cols-2 sm:gap-x-4">
        {topics.map((topic) => (
          <li key={topic.name}>
            <button
              type="button"
              aria-label={`${topic.name}, ${topic.total}문제 중 ${topic.learned}문제 학습 완료, ${topic.practicing}문제 학습 중`}
              onClick={() => onSelect(topic.name)}
              className="flex items-center gap-3 w-full min-h-[60px] px-2 py-2 text-left rounded-md hover:bg-gray-50"
            >
              <span className="flex-1 min-w-0">
                <span className="flex justify-between gap-3 text-base">
                  <span className="font-semibold text-text truncate">{topic.name}</span>
                  <span className="shrink-0 text-sm text-textSecondary tabular-nums">{topic.total}문제</span>
                </span>
                <MasteryBar mastery={topic} className="h-2 mt-2" />
              </span>
              <span className="shrink-0 text-gray-400">
                <AppIcon name="chevron-right" size={16} />
              </span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
