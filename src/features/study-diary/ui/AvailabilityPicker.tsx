import { cn } from "@/shared/lib/cn";
import type { DayAvailability } from "@/entities/study-day/model/study-day.type";

const OPTIONS: { value: DayAvailability; label: string }[] = [
  { value: "ok", label: "보통" },
  { value: "plans", label: "약속" },
  { value: "light", label: "가볍게" },
  { value: "off", label: "쉬기" },
];

interface AvailabilityPickerProps {
  value: DayAvailability;
  disabled?: boolean;
  onChange: (value: DayAvailability) => void;
}

/** 하루를 보통·약속·가볍게·쉬기 중에서 고른다 */
export function AvailabilityPicker({ value, disabled = false, onChange }: AvailabilityPickerProps) {
  return (
    <div className="flex w-full sm:w-auto p-1 rounded-md bg-gray-100">
      {OPTIONS.map((option) => (
        <button
          key={option.value}
          type="button"
          disabled={disabled}
          aria-pressed={value === option.value}
          onClick={() => onChange(option.value)}
          className={cn(
            "flex-1 min-w-[52px] min-h-[40px] px-1.5 whitespace-nowrap text-sm font-semibold rounded-sm disabled:opacity-50",
            value === option.value ? "bg-surface text-primary shadow-card" : "text-textSecondary",
          )}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}
