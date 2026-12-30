import { cn } from "@/shared/lib/cn";
import { formatDay, getDaysBetween } from "../model/pace";
import type { Outlook } from "../model/outlook";

/** 원래 어디까지 하면 되는지와, 지금 페이스면 어디까지 할 수 있는지를 나란히 보여준다 */
export function PaceOutlook({ outlook, className }: { outlook: Outlook; className?: string }) {
  const { leadDays, planEnd, finishOn, rows, boostOn } = outlook;
  const diff = getDaysBetween(finishOn, planEnd);
  const isSame = rows.every(({ plan, pace }) => plan === pace);
  const all = [...rows, { label: "끝나는 날", plan: formatDay(planEnd), pace: formatDay(finishOn) }];

  return (
    <section aria-label="지금 페이스" className={className}>
      <h3 className="text-base font-bold text-text">
        {diff > 0 ? (
          <>
            이 페이스면 <span className="text-primary">{diff}일 일찍</span> 끝나요
          </>
        ) : diff < 0 ? (
          `이 페이스면 ${-diff}일 늦게 끝나요`
        ) : (
          "원래 계획과 같은 페이스예요"
        )}
      </h3>
      <table className="w-full mt-3 text-sm sm:text-base border-collapse">
        <thead>
          <tr className="text-sm text-textSecondary">
            <th scope="col" className="pb-2 font-normal text-left">
              <span className="sr-only">언제까지</span>
            </th>
            <th scope="col" className="pb-2 font-normal text-center">
              원래 계획
            </th>
            {!isSame && (
              <th scope="col" className="pb-2 font-bold text-center text-brand-ink">
                이 페이스면
              </th>
            )}
          </tr>
        </thead>
        <tbody>
          {all.map(({ label, plan, pace }, index) => (
            <tr key={label} className="border-t border-border">
              <th scope="row" className="py-2.5 pr-2 font-normal text-left text-textSecondary break-keep">
                {label}
              </th>
              <td className="px-1 py-2.5 text-center text-text break-keep tabular-nums">{plan}</td>
              {!isSame && (
                <td className={cn("px-1 py-2.5 font-bold text-center text-text break-keep tabular-nums bg-brand-soft", index === all.length - 1 && "rounded-b-md")}>{pace}</td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
      {boostOn && (
        <p className="mt-3 text-sm text-textSecondary">
          오늘 하루치를 더 하면 <strong className="text-primary">{formatDay(boostOn)}에 끝나는 페이스</strong>가 돼요.
        </p>
      )}
      {!boostOn && leadDays > 0 && <p className="mt-3 text-sm text-textSecondary">지금까지처럼 계속했을 때예요.</p>}
    </section>
  );
}
