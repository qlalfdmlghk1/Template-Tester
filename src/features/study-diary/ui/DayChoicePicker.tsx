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
  isWeekend: boolean;
  disabled?: boolean;
  onChange: (value: DayChoice) => void;
}

/** 하루를 어떻게 보낼지. 약속을 고르면 집에 오는 시간을 이어서 고른다 */
export function DayChoicePicker({ value, isWeekend, disabled, onChange }: DayChoicePickerProps) {
  const homeAt = value.homeAt ?? DEFAULT_HOME_AT;
  return (
    <>
      <AvailabilityPicker value={value.availability} disabled={disabled} onChange={(availability) => onChange({ availability, homeAt: availability === "plans" ? homeAt : null })} />
      {value.availability === "plans" && <HomeTimePicker value={homeAt} isWeekend={isWeekend} disabled={disabled} onChange={(next) => onChange({ availability: "plans", homeAt: next })} />}
    </>
  );
}
