import { JS_ITEMS } from "@/entities/js-test/model/items";
import { JS_TOPICS } from "@/entities/js-test/model/topics";
import AppButton from "@/shared/ui/atoms/AppButton/AppButton";
import { CodeText } from "./CodeText";
import { TipNote } from "./TipNote";

interface KeyBookProps {
  /** 진단을 마친 뒤에 더해져 아직 안 푼 문법 */
  unsolvedIds: string[];
  onFocus: (id: string) => void;
}

/** 외울 줄을 주제별로 모두 모은 암기장 */
export function KeyBook({ unsolvedIds, onFocus }: KeyBookProps) {
  return (
    <div className="flex flex-col gap-3 sm:gap-4">
      {JS_TOPICS.map((name, topic) => (
        <section key={name} aria-label={name} className="p-5 sm:p-6 bg-surface rounded-lg shadow-card">
          <h2 className="text-lg font-bold tracking-tight text-text">{name}</h2>
          <ul className="list-none divide-y divide-border">
            {JS_ITEMS.filter((item) => item.topic === topic).map(({ id, key, python, tip, pairs }) => (
              <li key={id} className="py-4 last:pb-0">
                {unsolvedIds.includes(id) && <span className="inline-block mb-2 px-2 py-0.5 text-sm font-semibold rounded-sm bg-brand-soft text-brand-ink">안 푼 문제</span>}
                <div className="grid grid-cols-1 gap-x-6 gap-y-1 md:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
                  <pre className="text-base font-mono font-semibold whitespace-pre-wrap break-words text-text"><CodeText code={key} /></pre>
                  <pre className="text-sm font-mono whitespace-pre-wrap break-words text-textSecondary"><CodeText code={python} /></pre>
                </div>
                <TipNote item={{ tip, pairs }} className="mt-1.5 text-textSecondary" />
                <AppButton size="sm" variant="ghost" color="gray" className="mt-1 -ml-3" aria-label={`${key.split("\n")[0]} 집중 훈련`} onClick={() => onFocus(id)}>
                  집중 훈련
                </AppButton>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
