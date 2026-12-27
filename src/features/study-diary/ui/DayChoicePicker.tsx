import type { DayAvailability } from "@/entities/study-day/model/study-day.type";
import { DEFAULT_HOME_AT } from "../model/routine";
import { AvailabilityPicker } from "./AvailabilityPicker";
import { HomeTimePicker } from "./HomeTimePicker";

export interface DayChoice {
  availability: DayAvailability;
  homeAt: number | null;
  /** 연차처럼 달력에 없는 휴일인지 */
  isHoliday: boolean;
}

interface DayChoicePickerProps {
  value: DayChoice;
  /** 주말·공휴일이거나 휴일로 고른 날 */
  isFree: boolean;
  disabled?: boolean;
  onChange: (value: DayChoice) => void;
}

/** 하루를 어떻게 보낼지. 약속을 고르면 집에 오는 시간을 이어서 고른다 */
export function DayChoicePicker({ value, isFree, disabled, onChange }: DayChoicePickerProps) {
  const homeAt = value.homeAt ?? DEFAULT_HOME_AT;
  return (
    <>
      {value.availability === "plans" && (
        // 좁으면 버튼 아래로, 넓으면 버튼 왼쪽의 빈 자리로 간다
        <div className="order-last sm:order-none basis-full sm:basis-auto">
          <HomeTimePicker value={homeAt} isDayOff={isFree} disabled={disabled} onChange={(next) => onChange({ ...value, availability: "plans", homeAt: next })} />
        </div>
      )}
      <AvailabilityPicker value={value.availability} disabled={disabled} onChange={(availability) => onChange({ ...value, availability, homeAt: availability === "plans" ? homeAt : null })} />
    </>
  );
}
