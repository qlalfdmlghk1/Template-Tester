import AppIcon from "@/shared/ui/atoms/AppIcon/AppIcon";
import { cn } from "@/shared/lib/cn";
import { WEEKDAY_LABELS, getWeekday, parseDateKey } from "@/shared/lib/date";
import { countCompare } from "../model/weekCompare";
import type { StudyArea } from "../model/routine";
import type { CompareDay, CompareStatus } from "../model/weekCompare";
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

type ChipTone = "same" | "early" | "missing" | "extra";

interface Chip {
  label: string;
  area: StudyArea;
  tone: ChipTone;
  /** 계획과 달라진 점. 그대로 했으면 없다 */
  note?: string;
}

/** 실제로 한 것을 계획과 같은 순서로 놓고, 그 뒤에 계획에 없던 것을 붙인다 */
function getResultChips({ dateKey, planned, done }: CompareDay): Chip[] {
  const own = planned.flatMap(({ label, area, doneOn, isLeft }): Chip[] => {
    if (doneOn === dateKey) return [{ label, area, tone: "same" }];
    if (doneOn) return [{ label, area, tone: "early", note: doneOn < dateKey ? "미리 완료" : "나중에 완료" }];
    return isLeft ? [{ label, area, tone: "missing", note: "아직" }] : [];
  });
  const others = done.flatMap(({ label, area, lead }): Chip[] => {
    if (lead === 0) return [];
    return [{ label, area, tone: "extra", note: lead === null ? "추가" : lead > 0 ? `${toDays(lead)} 빨리` : `${toDays(-lead)} 늦게` }];
  });
  return [...own, ...others];
}

const cellLabel = "shrink-0 w-8 pt-1 text-sm text-textSecondary sm:hidden";
const columns = "sm:grid-cols-[44px_minmax(0,2fr)_minmax(0,3fr)_92px]";

/** 계획과 실제가 똑같은 모양이어서, 다르게 보이는 것만 살피면 된다 */
function ChipList({ label, chips }: { label: string; chips: Chip[] }) {
  return (
    <div className={cn("flex min-w-0 gap-1", chips.length === 0 && "hidden sm:flex")}>
      <span className={cellLabel}>{label}</span>
      <ul className="flex flex-wrap min-w-0 gap-1.5 list-none">
        {chips.map(({ label: name, area, tone, note }) => {
          const { card, text, icon } = getArea(area);
          const isMissing = tone === "missing";
          return (
            <li
              key={`${name}-${note}`}
              className={cn(
                "flex items-center gap-1.5 min-h-[34px] px-2.5 py-1 text-base leading-snug rounded-sm break-keep border",
                isMissing ? "border-dashed border-gray-400" : cn("border-transparent", card),
                // 그날 한 것이 아니면 글자를 흐리게 해 한 것과 헷갈리지 않게 한다
                isMissing || tone === "early" ? "text-textSecondary" : "font-semibold text-text",
              )}
            >
              <AppIcon name={icon} size={14} className={cn("shrink-0", isMissing ? "text-textSecondary" : text)} />
              <span>
                {name}
                {note && <span className={cn("ml-1.5 text-sm whitespace-nowrap", isMissing ? "font-bold text-primary" : note.endsWith("빨리") ? "text-green-800" : "font-normal")}>{note}</span>}
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function CompareRow({ day, isToday }: { day: CompareDay; isToday: boolean }) {
  const { dateKey, planned, status, leftCount } = day;
  const badge = BADGES[status];
  return (
    <li
      aria-current={isToday ? "date" : undefined}
      className={cn("grid grid-cols-[40px_minmax(0,1fr)] items-start gap-x-3 gap-y-2 px-3 py-3 border-t border-border first:border-t-0 sm:first:border-t", columns, isToday && "rounded-md border-transparent ring-2 ring-inset ring-primary [&+li]:border-transparent")}
    >
      <span className={cn("row-span-3 sm:row-span-1 pt-0.5 text-center text-base font-bold leading-tight", isToday ? "text-primary" : "text-text")}>
        {isToday ? "오늘" : WEEKDAY_LABELS[getWeekday(dateKey)]}
        <span className="block text-sm font-normal tabular-nums">{parseDateKey(dateKey).day}일</span>
      </span>
      <ChipList label="계획" chips={planned.map(({ label, area }) => ({ label, area, tone: "same" }))} />
      <ChipList label="한 것" chips={getResultChips(day)} />
      {badge && (
        <p className={cn("flex items-center justify-self-start sm:justify-self-end gap-1 ml-9 sm:ml-0 sm:mt-1.5 text-sm font-semibold whitespace-nowrap", badge.className)}>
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
