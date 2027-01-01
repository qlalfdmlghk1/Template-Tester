import AppIcon from "@/shared/ui/atoms/AppIcon/AppIcon";
import { cn } from "@/shared/lib/cn";
import { WEEKDAY_LABELS, getWeekday, parseDateKey } from "@/shared/lib/date";
import { countCompare } from "../model/weekCompare";
import type { CompareDay, CompareStatus, DoneItem } from "../model/weekCompare";
import { getArea } from "./planStyle";

const BADGES: Record<CompareStatus, { label: string; className: string; icon?: string } | null> = {
  early: { label: "빨리 완료", className: "text-green-800", icon: "check" },
  onTime: { label: "계획대로", className: "text-primary", icon: "check" },
  late: { label: "늦게 완료", className: "text-textSecondary", icon: "check" },
  left: { label: "남음", className: "px-2 py-0.5 rounded-sm bg-yellow-100 text-yellow-800" },
  planned: { label: "예정", className: "text-textSecondary font-normal" },
  none: null,
};

const toDays = (count: number) => (count === 1 ? "하루" : `${count}일`);

function getLeadText({ lead }: DoneItem): string | null {
  if (lead === null) return "추가";
  if (lead === 0) return null;
  return lead > 0 ? `${toDays(lead)} 빨리` : `${toDays(-lead)} 늦게`;
}

const chipClass = "flex items-center gap-1.5 min-h-[32px] px-2.5 py-1 text-base leading-snug rounded-sm break-keep";
const cellLabel = "shrink-0 w-8 pt-1 text-sm text-textSecondary sm:hidden";
const columns = "sm:grid-cols-[44px_minmax(0,1fr)_minmax(0,1fr)_92px]";

function CompareRow({ day, isToday }: { day: CompareDay; isToday: boolean }) {
  const { dateKey, planned, done, status, leftCount } = day;
  const badge = BADGES[status];
  return (
    <li
      aria-current={isToday ? "date" : undefined}
      className={cn("grid grid-cols-[40px_minmax(0,1fr)] items-start gap-x-3 gap-y-2 px-3 py-3 border-t border-border first:border-t-0 sm:first:border-t", columns, isToday && "rounded-md border-transparent bg-brand-soft [&+li]:border-transparent")}
    >
      <span className={cn("row-span-3 sm:row-span-1 pt-0.5 text-center text-base font-bold leading-tight", isToday ? "text-primary" : "text-text")}>
        {isToday ? "오늘" : WEEKDAY_LABELS[getWeekday(dateKey)]}
        <span className="block text-sm font-normal tabular-nums">{parseDateKey(dateKey).day}일</span>
      </span>

      <div className="flex min-w-0 gap-1">
        <span className={cellLabel}>계획</span>
        <ul className="flex flex-wrap min-w-0 gap-1.5 list-none">
          {planned.map(({ label, area, doneOn, isLeft }) => (
            <li key={`${label}-${doneOn}`} className={cn(chipClass, "border", doneOn ? "border-transparent text-textSecondary" : isLeft ? "border-dashed border-primary font-semibold bg-surface text-text" : "border-border bg-surface text-text")}>
              {doneOn ? <AppIcon name="check" size={14} className="shrink-0 text-primary" /> : <AppIcon name={getArea(area).icon} size={14} className={cn("shrink-0", getArea(area).text)} />}
              <span>
                {label}
                {(doneOn || isLeft) && <span className="sr-only">, {doneOn ? "완료" : "남음"}</span>}
              </span>
            </li>
          ))}
        </ul>
      </div>

      {done.length === 0 ? (
        <span className="hidden sm:block" />
      ) : (
        <div className="flex min-w-0 gap-1">
          <span className={cellLabel}>한 것</span>
          <ul className="flex flex-wrap min-w-0 gap-1.5 list-none">
            {done.map((item) => {
              const lead = getLeadText(item);
              const { card, text, icon } = getArea(item.area);
              return (
                <li key={`${item.label}-${item.lead}`} className={cn(chipClass, "font-semibold text-text", isToday ? "bg-surface" : card)}>
                  <AppIcon name={icon} size={14} className={cn("shrink-0", text)} />
                  <span>
                    {item.label}
                    {lead && <span className={cn("ml-1.5 text-sm whitespace-nowrap", item.lead !== null && item.lead > 0 ? "text-green-800" : "font-normal text-textSecondary")}>{lead}</span>}
                  </span>
                </li>
              );
            })}
          </ul>
        </div>
      )}

      {badge && (
        <p className={cn("flex items-center justify-self-start sm:justify-self-end gap-1 ml-9 sm:ml-0 sm:mt-1 text-sm font-semibold whitespace-nowrap", badge.className)}>
          {badge.icon && <AppIcon name={badge.icon} size={14} />}
          {status === "left" ? `${leftCount}개 남음` : badge.label}
        </p>
      )}
    </li>
  );
}

/** 처음 세운 계획과 실제로 한 것을 날마다 나란히 보여준다 */
export function WeekCompare({ days, todayKey }: { days: CompareDay[]; todayKey: string }) {
  const { early, left } = countCompare(days);

  return (
    <section aria-label="계획과 실제" className="p-5 sm:p-6 bg-surface rounded-lg shadow-card">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-lg font-bold tracking-tight text-text">계획과 실제</h2>
        <div className="flex gap-1.5 text-sm font-semibold">
          {early > 0 && <span className="px-2.5 py-1 rounded-sm bg-green-100 text-green-800">빨리 끝낸 것 {early}개</span>}
          {left > 0 && <span className="px-2.5 py-1 rounded-sm bg-yellow-100 text-yellow-800">남은 것 {left}개</span>}
        </div>
      </div>
      <div aria-hidden="true" className={cn("hidden sm:grid gap-x-3 mt-4 px-3 pb-2 text-sm text-textSecondary", columns)}>
        <span />
        <span>원래 계획</span>
        <span>실제로 한 것</span>
        <span />
      </div>
      <ol className="mt-2 sm:mt-0 -mx-3 list-none">
        {days.map((day) => (
          <CompareRow key={day.dateKey} day={day} isToday={day.dateKey === todayKey} />
        ))}
      </ol>
    </section>
  );
}
