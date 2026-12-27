import type { DayAvailability } from "@/entities/study-day/model/study-day.type";
import { DEFAULT_HOME_AT } from "../model/routine";
import { AvailabilityPicker } from "./AvailabilityPicker";
import { HomeTimePicker } from "./HomeTimePicker";

export interface DayChoice {
  availability: DayAvailability;
  homeAt: number | null;
}

interface DayChoicePickerProps {
  value: DayChoice;
  isDayOff: boolean;
  disabled?: boolean;
  onChange: (value: DayChoice) => void;
}

/** 하루를 어떻게 보낼지. 약속을 고르면 집에 오는 시간을 이어서 고른다 */
export function DayChoicePicker({ value, isDayOff, disabled, onChange }: DayChoicePickerProps) {
  const homeAt = value.homeAt ?? DEFAULT_HOME_AT;
  return (
    <>
      {value.availability === "plans" && (
        // 좁으면 버튼 아래로, 넓으면 버튼 왼쪽의 빈 자리로 간다
        <div className="order-last sm:order-none basis-full sm:basis-auto">
          <HomeTimePicker value={homeAt} isDayOff={isDayOff} disabled={disabled} onChange={(next) => onChange({ availability: "plans", homeAt: next })} />
        </div>
      )}
      <AvailabilityPicker value={value.availability} isDayOff={isDayOff} disabled={disabled} onChange={(availability) => onChange({ availability, homeAt: availability === "plans" ? homeAt : null })} />
    </>
  );
}
