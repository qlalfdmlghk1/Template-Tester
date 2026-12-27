import { cn } from "@/shared/lib/cn";
import type { DayAvailability } from "@/entities/study-day/model/study-day.type";

const OPTIONS: { value: DayAvailability; label: string }[] = [
  { value: "ok", label: "보통" },
  { value: "plans", label: "약속" },
  { value: "holiday", label: "휴일" },
  { value: "light", label: "가볍게" },
  { value: "off", label: "쉬기" },
];

interface AvailabilityPickerProps {
  value: DayAvailability;
  /** 주말과 공휴일은 이미 휴일이라 휴일을 고르지 않는다 */
  isDayOff: boolean;
  disabled?: boolean;
  onChange: (value: DayAvailability) => void;
}

/** 하루를 보통·약속·휴일·가볍게·쉬기 중에서 고른다 */
export function AvailabilityPicker({ value, isDayOff, disabled = false, onChange }: AvailabilityPickerProps) {
  return (
    <div className="flex w-full sm:w-auto p-1 rounded-md bg-gray-100">
      {OPTIONS.filter((option) => !isDayOff || option.value !== "holiday").map((option) => (
        <button
          key={option.value}
          type="button"
          disabled={disabled}
          aria-pressed={value === option.value}
          onClick={() => onChange(option.value)}
          className={cn(
            "flex-auto min-w-[44px] sm:min-w-[52px] min-h-[40px] px-1 whitespace-nowrap text-sm font-semibold rounded-sm disabled:opacity-50",
            value === option.value ? "bg-surface text-primary shadow-card" : "text-textSecondary",
          )}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}
