import AppButton from "@/shared/ui/atoms/AppButton/AppButton";
import AppIcon from "@/shared/ui/atoms/AppIcon/AppIcon";
import { AICE_ITEMS, AICE_TOPICS } from "@/entities/aice/model/items";

interface CodeBookProps {
  learnedIds: ReadonlySet<string>;
  onPractice: (id: string) => void;
}

/** 외울 코드를 주제별로 모두 모은 암기장 */
export function CodeBook({ learnedIds, onPractice }: CodeBookProps) {
  return (
    <div className="flex flex-col gap-3 sm:gap-4">
      {AICE_TOPICS.map((name, topic) => (
        <section key={name} aria-label={name} className="p-5 sm:p-6 bg-surface rounded-lg shadow-card">
          <h2 className="text-lg font-bold tracking-tight text-text">{name}</h2>
          <ul className="list-none divide-y divide-border">
            {AICE_ITEMS.filter((item) => item.topic === topic).map(({ id, question, key, tip }) => (
              <li key={id} className="py-4 last:pb-0">
                <div className="flex items-start justify-between gap-3">
                  <p className="min-w-0 text-base font-semibold leading-snug break-keep text-text">
                    {learnedIds.has(id) && <AppIcon name="check" size={16} className="inline mr-1 text-primary" />}
                    {learnedIds.has(id) && <span className="sr-only">외움, </span>}
                    {question}
                  </p>
                  <AppButton size="sm" variant="outline" color="gray" className="shrink-0" aria-label={`써 보기: ${question}`} onClick={() => onPractice(id)}>
                    써 보기
                  </AppButton>
                </div>
                <pre className="mt-2 p-3 text-sm sm:text-base font-mono leading-relaxed whitespace-pre-wrap break-words rounded-md bg-gray-50 text-text">{key}</pre>
                <p className="mt-2 text-sm break-keep text-textSecondary">{tip}</p>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
