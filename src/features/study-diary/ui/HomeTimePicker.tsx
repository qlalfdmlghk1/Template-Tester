import { AppSelect } from "@/shared/ui/atoms/AppSelect";
import { formatMinutes, getMinutesAfterHome } from "../model/routine";

interface HomeTimePickerProps {
  /** 0시부터 센 분 */
  value: number;
  isWeekend: boolean;
  disabled?: boolean;
  onChange: (value: number) => void;
}

const LATEST = 24 * 60;

function formatHome(minutes: number): string {
  if (minutes >= LATEST) return "밤 12시 이후";
  const hour = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return `${hour >= 21 ? "밤" : hour >= 18 ? "저녁" : "오후"} ${hour - 12}시${rest ? ` ${rest}분` : ""}`;
}

// 밤 10시 30분부터는 10분 차이로 할 수 있는 양이 달라진다
const OPTIONS = [...Array.from({ length: 17 }, (_, index) => 14 * 60 + index * 30), ...Array.from({ length: 10 }, (_, index) => 22 * 60 + 30 + index * 10)].map((minutes) => ({
  value: minutes,
  label: formatHome(minutes),
}));

function getResult(homeAt: number, isWeekend: boolean): string {
  const minutes = getMinutesAfterHome(homeAt);
  if (minutes < 10) return "늦었으니 쉬어요";
  if (isWeekend) return `${formatMinutes(minutes)} 안에 할 수 있는 만큼 해요`;
  return minutes >= 60 ? "평소처럼 1시간 해요" : `${minutes}분만 해요`;
}

/** 약속이 끝나고 집에 오는 시각을 고르면 그날 얼마나 할지 알려준다 */
export function HomeTimePicker({ value, isWeekend, disabled = false, onChange }: HomeTimePickerProps) {
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-2 w-full text-sm text-textSecondary">
      <span className="font-semibold text-text">집에 오는 시간</span>
      <div className="w-[150px]">
        <AppSelect ariaLabel="집에 오는 시간" options={OPTIONS} value={value} disabled={disabled} portal onChange={(next) => onChange(Number(next))} />
      </div>
      <span aria-live="polite">{getResult(value, isWeekend)}</span>
    </div>
  );
}
