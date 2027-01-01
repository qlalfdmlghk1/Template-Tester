import AppButton from "@/shared/ui/atoms/AppButton/AppButton";
import AppIcon from "@/shared/ui/atoms/AppIcon/AppIcon";
import { addDaysToDateKey, getWeek } from "@/shared/lib/date";
import { formatDay } from "../model/pace";

interface WeekHeaderProps {
  /** 월요일부터 일요일까지 */
  week: string[];
  todayKey: string;
  /** 앞뒤 주로 옮긴다 (-1, 1) */
  onMove: (amount: number) => void;
  /** 지난 주는 바꿀 수 없어 넘기지 않는다 */
  onEdit?: () => void;
}

/** 보고 있는 주와 앞뒤 주로 가는 버튼. 아래 카드가 모두 이 주를 따른다 */
export function WeekHeader({ week, todayKey, onMove, onEdit }: WeekHeaderProps) {
  const [monday, sunday] = [week[0], week[6]];
  const thisMonday = getWeek(todayKey)[0];
  const title = monday === thisMonday ? "이번 주" : monday === addDaysToDateKey(thisMonday, 7) ? "다음 주" : monday === addDaysToDateKey(thisMonday, -7) ? "지난주" : null;
  const range = `${formatDay(monday)} ~ ${formatDay(sunday)}`;
  const arrowClass = "flex items-center justify-center w-11 h-11 rounded-full text-textSecondary hover:bg-gray-100";

  return (
    <div className="flex items-center justify-between gap-2 mb-4">
      <div aria-live="polite">
        <h1 className="text-2xl font-bold tracking-tight text-text">{title ?? range}</h1>
        {title && <p className="mt-0.5 text-sm text-textSecondary tabular-nums">{range}</p>}
      </div>
      <div className="flex shrink-0 items-center">
        {onEdit && (
          <AppButton variant="outline" color="gray" size="sm" onClick={onEdit}>
            계획 바꾸기
          </AppButton>
        )}
        <button type="button" aria-label="이전 주" className={arrowClass} onClick={() => onMove(-1)}>
          <AppIcon name="chevron-left" size={18} />
        </button>
        <button type="button" aria-label="다음 주" className={`${arrowClass} -mr-2`} onClick={() => onMove(1)}>
          <AppIcon name="chevron-right" size={18} />
        </button>
      </div>
    </div>
  );
}
