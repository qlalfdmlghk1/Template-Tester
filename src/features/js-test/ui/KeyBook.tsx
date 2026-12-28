import { JS_ITEMS } from "@/entities/js-test/model/items";
import { JS_TOPICS } from "@/entities/js-test/model/topics";
import AppButton from "@/shared/ui/atoms/AppButton/AppButton";
import { PlainText } from "./PlainText";

interface KeyBookProps {
  onFocus: (id: string) => void;
}

/** 외울 줄을 주제별로 모두 모은 암기장 */
export function KeyBook({ onFocus }: KeyBookProps) {
  return (
    <div className="flex flex-col gap-3 sm:gap-4">
      {JS_TOPICS.map((name, topic) => (
        <section key={name} aria-label={name} className="p-5 sm:p-6 bg-surface rounded-lg shadow-card">
          <h2 className="text-lg font-bold tracking-tight text-text">{name}</h2>
          <ul className="list-none divide-y divide-border">
            {JS_ITEMS.filter((item) => item.topic === topic).map(({ id, key, python, tip }) => (
              <li key={id} className="py-4 last:pb-0">
                <div className="grid grid-cols-1 gap-x-6 gap-y-1 md:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
                  <pre className="text-base font-mono font-semibold whitespace-pre-wrap break-words text-text">{key}</pre>
                  <pre className="text-sm font-mono whitespace-pre-wrap break-words text-textSecondary">{python}</pre>
                </div>
                <p className="mt-1.5 text-base text-textSecondary"><PlainText text={tip} /></p>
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
