import { cn } from "@/shared/lib/cn";

interface TopicProgressProps {
  topics: { name: string; done: number; total: number }[];
  /** "D-84" */
  daysLabel: string;
}

/** 주제마다 몇 개를 외웠는지와 시험까지 남은 날 */
export function TopicProgress({ topics, daysLabel }: TopicProgressProps) {
  const done = topics.reduce((sum, topic) => sum + topic.done, 0);
  const total = topics.reduce((sum, topic) => sum + topic.total, 0);
  const current = topics.findIndex((topic) => topic.done < topic.total);
  return (
    <aside aria-label="외운 코드" className="p-5 bg-surface rounded-lg shadow-card">
      <div className="flex items-end justify-between gap-3">
        <p className="text-base text-text">
          외운 코드 <strong className="text-2xl text-primary tabular-nums">{done}</strong>
          <span className="text-textSecondary tabular-nums">/{total}</span>
        </p>
        <p className="text-base font-bold text-text tabular-nums">{daysLabel}</p>
      </div>
      <ol className="mt-4 space-y-3 list-none">
        {topics.map((topic, index) => (
          <li key={topic.name}>
            <p className="flex justify-between gap-2 text-sm">
              <span className={cn(index === current ? "font-bold text-primary" : "text-text")}>
                {index + 1}. {topic.name}
              </span>
              <span className="text-textSecondary tabular-nums">
                {topic.done}/{topic.total}
              </span>
            </p>
            <span aria-hidden="true" className="block h-2 mt-1 rounded-full overflow-hidden bg-gray-100">
              <span className="block h-full rounded-full bg-hero" style={{ width: `${(topic.done / topic.total) * 100}%` }} />
            </span>
          </li>
        ))}
      </ol>
      <p className="mt-4 text-sm break-keep text-textSecondary">모델링부터 외우고, 잊을 때쯤 다시 나와요.</p>
    </aside>
  );
}
