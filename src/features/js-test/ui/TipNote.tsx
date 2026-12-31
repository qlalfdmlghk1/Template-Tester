import { cn } from "@/shared/lib/cn";
import type { JsItem } from "@/entities/js-test/model/js-test.type";
import { CodeText } from "./CodeText";
import { PlainText } from "./PlainText";

/** 외울 줄 아래에 붙는 설명과, 헷갈리기 쉬워 나란히 두는 코드 */
export function TipNote({ item, className }: { item: Pick<JsItem, "tip" | "pairs">; className?: string }) {
  return (
    <>
      <p className={cn("text-base text-text", className)}>
        <PlainText text={item.tip} />
      </p>
      {item.pairs && (
        <dl className="grid gap-2 mt-3 text-left">
          {item.pairs.map(({ label, code }) => (
            <div key={label} className="min-w-0 p-3 rounded-md bg-gray-50">
              <dt className="text-sm text-textSecondary">{label}</dt>
              <dd className="mt-1 text-sm sm:text-base font-mono font-semibold whitespace-pre-wrap break-words text-text"><CodeText code={code} /></dd>
            </div>
          ))}
        </dl>
      )}
    </>
  );
}
