import AppIcon from "@/shared/ui/atoms/AppIcon/AppIcon";
import { cn } from "@/shared/lib/cn";
import { WEEKDAY_LABELS, getWeekday, parseDateKey } from "@/shared/lib/date";
import { countCompare } from "../model/weekCompare";
import type { CompareDay, CompareStatus, DoneItem } from "../model/weekCompare";

const BADGES: Record<CompareStatus, { label: string; className: string } | null> = {
  early: { label: "빨리 완료", className: "bg-green-100 text-green-800" },
  onTime: { label: "계획대로", className: "bg-brand-soft text-brand-ink" },
  late: { label: "늦게 완료", className: "bg-gray-100 text-textSecondary" },
  left: { label: "남음", className: "bg-yellow-100 text-yellow-800" },
  planned: { label: "예정", className: "bg-gray-100 text-textSecondary" },
  none: null,
};

const toDays = (count: number) => (count === 1 ? "하루" : `${count}일`);

function getLeadText({ lead }: DoneItem): string | null {
  if (lead === null) return "추가";
  if (lead === 0) return null;
  return lead > 0 ? `${toDays(lead)} 빨리` : `${toDays(-lead)} 늦게`;
}

const cellLabel = "shrink-0 w-9 text-sm text-textSecondary sm:hidden";

function CompareRow({ day, isToday }: { day: CompareDay; isToday: boolean }) {
  const { dateKey, planned, done, status, leftCount } = day;
  const badge = BADGES[status];
  return (
    <li
      aria-current={isToday ? "date" : undefined}
      className={cn("grid grid-cols-[40px_minmax(0,1fr)_auto] sm:grid-cols-[48px_minmax(0,1fr)_minmax(0,1fr)_88px] items-start gap-x-3 gap-y-2 px-3 py-3.5 border-t border-border", isToday && "bg-gray-50")}
    >
      <span className={cn("text-center text-base font-bold leading-tight", isToday ? "text-primary" : "text-text")}>
        {WEEKDAY_LABELS[getWeekday(dateKey)]}
        <span className="block text-sm font-normal tabular-nums">{parseDateKey(dateKey).day}일</span>
      </span>

      <div className="flex min-w-0 gap-1">
        <span className={cellLabel}>계획</span>
        {planned.length === 0 ? (
          <span className="text-base text-textSecondary">없음</span>
        ) : (
          <ul className="min-w-0 space-y-1 list-none">
            {planned.map(({ label, doneOn, isLeft }) => (
              <li key={`${label}-${doneOn}`} className={cn("flex items-start gap-1.5 text-base leading-snug break-keep", isLeft ? "font-bold text-text" : doneOn ? "text-textSecondary" : "text-text")}>
                <span className="flex items-center justify-center shrink-0 w-4 h-[22px]">
                  {doneOn ? <AppIcon name="check" size={14} className="text-primary" /> : <span aria-hidden="true" className={cn("w-2 h-2 rounded-full border-2", isLeft ? "border-primary" : "border-gray-300")} />}
                </span>
                <span>
                  {label}
                  {doneOn && <span className="sr-only">, 완료</span>}
                  {isLeft && <span className="sr-only">, 남음</span>}
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className={cn("flex col-start-2 col-span-2 sm:col-start-auto sm:col-span-1 order-last sm:order-none min-w-0 gap-1", done.length === 0 && "hidden sm:flex")}>
        <span className={cellLabel}>한 것</span>
        {done.length === 0 ? (
          <span className="text-base text-textSecondary" aria-label="아직 없음">
            -
          </span>
        ) : (
          <ul className="min-w-0 space-y-1 list-none">
            {done.map((item) => {
              const lead = getLeadText(item);
              return (
                <li key={`${item.label}-${item.lead}`} className="text-base font-semibold leading-snug text-text">
                  {item.label}
                  {lead && (
                    <span className={cn("inline-block ml-1.5 px-1.5 text-sm font-semibold rounded-sm whitespace-nowrap", item.lead !== null && item.lead > 0 ? "bg-green-100 text-green-800" : "bg-gray-100 text-textSecondary")}>
                      {lead}
                    </span>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </div>

      <div className="text-right sm:text-center">
        {badge && <span className={cn("inline-block px-2 py-0.5 text-sm font-semibold rounded-sm whitespace-nowrap", badge.className)}>{status === "left" ? `${leftCount}개 남음` : badge.label}</span>}
      </div>
    </li>
  );
}

/** 처음 세운 계획과 실제로 한 것을 날마다 나란히 보여준다 */
export function WeekCompare({ days, todayKey }: { days: CompareDay[]; todayKey: string }) {
  const { early, left } = countCompare(days);
  const summary = [early > 0 && `${early}개를 계획보다 빨리 끝냈어요`, left > 0 && `${left}개가 남아 있어요`].filter(Boolean).join(", ");

  return (
    <section aria-label="계획과 실제" className="p-5 sm:p-6 bg-surface rounded-lg shadow-card">
      <h2 className="text-xl font-bold tracking-tight text-text">계획과 실제</h2>
      <p className="mt-0.5 text-sm text-textSecondary">{summary || "처음 세운 계획과 실제로 한 것을 비교해요"}</p>
      <div aria-hidden="true" className="hidden sm:grid grid-cols-[48px_minmax(0,1fr)_minmax(0,1fr)_88px] gap-x-3 mt-4 px-3 pb-2 text-sm text-textSecondary">
        <span />
        <span>원래 계획</span>
        <span>실제로 한 것</span>
        <span />
      </div>
      <ol className="mt-4 sm:mt-0 -mx-3 sm:mx-0 list-none">
        {days.map((day) => (
          <CompareRow key={day.dateKey} day={day} isToday={day.dateKey === todayKey} />
        ))}
      </ol>
    </section>
  );
}
