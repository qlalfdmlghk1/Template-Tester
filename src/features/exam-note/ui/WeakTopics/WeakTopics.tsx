import { cn } from "@/shared/lib/cn";

interface WeakTopicsProps {
  topics: { name: string; count: number }[];
  selected: string;
  /** 같은 주제를 다시 누르면 빈 문자열을 넘긴다 */
  onSelect: (topic: string) => void;
}

/** 남은 오답이 많은 주제. 누르면 목록이 그 주제로 좁혀진다 */
export function WeakTopics({ topics, selected, onSelect }: WeakTopicsProps) {
  const max = Math.max(1, ...topics.map((topic) => topic.count));

  return (
    <section aria-label="자주 틀리는 주제" className="p-6 bg-surface rounded-lg shadow-card">
      <h3 className="text-lg font-bold tracking-tight text-text">자주 틀리는 주제</h3>
      {topics.length === 0 ? (
        <p className="mt-2 text-sm text-textSecondary">남은 오답이 없어요.</p>
      ) : (
        <ul className="flex flex-col gap-1 mt-3 -mx-3 list-none">
          {topics.map(({ name, count }) => {
            const isSelected = selected === name;

            return (
              <li key={name}>
                <button
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => onSelect(isSelected ? "" : name)}
                  className={cn(
                    "block w-full px-3 py-2 text-left rounded-md transition-colors",
                    isSelected ? "bg-brand-soft" : "hover:bg-gray-100",
                  )}
                >
                  <span className="flex justify-between text-sm">
                    <span className="font-semibold text-text">{name}</span>
                    <span className="text-textSecondary tabular-nums">{count}문제</span>
                  </span>
                  <span className="block h-2 mt-1.5 bg-gray-100 rounded-full overflow-hidden">
                    <span className="block h-full bg-primary rounded-full" style={{ width: `${(count / max) * 100}%` }} />
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
